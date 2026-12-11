/* Lectura de DICOM en el navegador: decodificación de píxeles, ventana y escala. */
(function(){
"use strict";
const TSNAME={
 '1.2.840.10008.1.2':'Implicit VR Little Endian','1.2.840.10008.1.2.1':'Explicit VR Little Endian',
 '1.2.840.10008.1.2.1.99':'Deflated Explicit VR LE','1.2.840.10008.1.2.2':'Explicit VR Big Endian',
 '1.2.840.10008.1.2.5':'RLE Lossless','1.2.840.10008.1.2.4.50':'JPEG Baseline',
 '1.2.840.10008.1.2.4.51':'JPEG Extended','1.2.840.10008.1.2.4.57':'JPEG Lossless',
 '1.2.840.10008.1.2.4.70':'JPEG Lossless SV1','1.2.840.10008.1.2.4.80':'JPEG-LS sin pérdida',
 '1.2.840.10008.1.2.4.81':'JPEG-LS','1.2.840.10008.1.2.4.90':'JPEG 2000 sin pérdida',
 '1.2.840.10008.1.2.4.91':'JPEG 2000'};

function rleSegments(data,px){
 const dv=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const n=dv.getUint32(0,true),offs=[];
 for(let i=0;i<n;i++)offs.push(dv.getUint32(4+i*4,true));
 const segs=[];
 for(let s=0;s<n;s++){
  const start=offs[s],end=(s+1<n&&offs[s+1]>0)?offs[s+1]:data.byteLength;
  const out=new Uint8Array(px);let o=0,i=start;
  while(i<end&&o<px){
   const b=dv.getInt8(i++);
   if(b>=0){const c=b+1;for(let k=0;k<c&&o<px;k++)out[o++]=data[i++];}
   else if(b!==-128){const c=-b+1,v=data[i++];for(let k=0;k<c&&o<px;k++)out[o++]=v;}
  }
  segs.push(out);
 }
 return segs;
}

async function jpegViaBrowser(bytes,px){
 const bmp=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
 const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;
 const x=c.getContext('2d');x.drawImage(bmp,0,0);
 const d=x.getImageData(0,0,bmp.width,bmp.height).data;
 const out=new Uint16Array(bmp.width*bmp.height);
 for(let i=0,j=0;i<out.length;i++,j+=4)out[i]=d[j];
 return out;
}

window.readDicom=async function(buf){
 if(typeof dicomParser==='undefined')throw new Error('No se cargó el lector de DICOM.');
 const ba=new Uint8Array(buf);
 let ds=null,headless=false,headlessExplicit=false;
 const rawParse=explicit=>{
  const bs=new dicomParser.ByteStream(dicomParser.littleEndianByteArrayParser,ba,0);
  const d=new dicomParser.DataSet(bs.byteArrayParser,bs.byteArray,{});
  if(explicit)dicomParser.parseDicomDataSetExplicit(d,bs,bs.byteArray.length);
  else dicomParser.parseDicomDataSetImplicit(d,bs,bs.byteArray.length);
  return d.uint16('x00280010')?d:null;};
 try{ds=dicomParser.parseDicom(ba);}
 catch(e){
  try{ds=rawParse(false);}catch(e2){}
  if(!ds){try{ds=rawParse(true);headlessExplicit=true;}catch(e3){}}
  if(!ds)throw new Error('No parece un archivo DICOM legible. '+(e.message||''));
  headless=true;
 }
 const cols=ds.uint16('x00280011'),rows=ds.uint16('x00280010');
 if(!cols||!rows)throw new Error('El archivo no declara filas y columnas de imagen.');
 const ts=(headless?(headlessExplicit?'1.2.840.10008.1.2.1':'1.2.840.10008.1.2'):(ds.string('x00020010')||'1.2.840.10008.1.2')).trim();
 const bits=ds.uint16('x00280100')||16;
 const signed=(ds.uint16('x00280103')||0)===1;
 const samples=ds.uint16('x00280002')||1;
 const photo=(ds.string('x00280004')||'MONOCHROME2').trim();
 const slope=parseFloat(ds.string('x00281053')||'1')||1;
 const inter=parseFloat(ds.string('x00281052')||'0')||0;
 const pe=ds.elements.x7fe00010;
 if(!pe)throw new Error('El archivo no contiene datos de píxel.');
 const px=rows*cols;
 let raw=null;

 const uncompressed=['1.2.840.10008.1.2','1.2.840.10008.1.2.1','1.2.840.10008.1.2.2'];
 if(uncompressed.indexOf(ts)>=0){
  if(ts==='1.2.840.10008.1.2.2')throw new Error('Big Endian explícito no soportado. Exporta el estudio como Explicit VR Little Endian.');
  if(bits>8){
   const v=new DataView(ba.buffer,ba.byteOffset+pe.dataOffset,Math.min(pe.length,px*2));
   raw=signed?new Int32Array(px):new Uint32Array(px);
   for(let i=0;i<px;i++)raw[i]=signed?v.getInt16(i*2,true):v.getUint16(i*2,true);
  }else{
   raw=new Uint32Array(px);
   for(let i=0;i<px;i++)raw[i]=ba[pe.dataOffset+i];
  }
 } else if(ts==='1.2.840.10008.1.2.5'){
  const fr=dicomParser.readEncapsulatedPixelData(ds,pe,0);
  const segs=rleSegments(fr,px);
  raw=signed?new Int32Array(px):new Uint32Array(px);
  if(bits>8&&segs.length>=2){for(let i=0;i<px;i++){let v=(segs[0][i]<<8)|segs[1][i];if(signed&&v>32767)v-=65536;raw[i]=v;}}
  else{for(let i=0;i<px;i++)raw[i]=segs[0][i];}
 } else if(ts==='1.2.840.10008.1.2.4.57'||ts==='1.2.840.10008.1.2.4.70'){
  if(!window.JpegLosslessDecoder)throw new Error('No se cargó el decodificador JPEG Lossless.');
  const fr=dicomParser.readEncapsulatedPixelData(ds,pe,0);
  const dec=new window.JpegLosslessDecoder();
  const ab=fr.buffer.slice(fr.byteOffset,fr.byteOffset+fr.byteLength);
  const out=dec.decompress(ab,0,ab.byteLength);
  const bpc=Math.max(1,Math.round(out.byteLength/(px*(dec.numComp||1))));
  raw=signed?new Int32Array(px):new Uint32Array(px);
  if(bpc>=2){const v=new DataView(out);for(let i=0;i<px;i++)raw[i]=signed?v.getInt16(i*2,true):v.getUint16(i*2,true);}
  else{const u=new Uint8Array(out);for(let i=0;i<px;i++)raw[i]=u[i];}
 } else if(ts==='1.2.840.10008.1.2.4.50'||ts==='1.2.840.10008.1.2.4.51'){
  const fr=dicomParser.readEncapsulatedPixelData(ds,pe,0);
  const g=await jpegViaBrowser(fr,px);
  raw=new Uint32Array(px);for(let i=0;i<px;i++)raw[i]=g[i];
 } else {
  throw new Error('Sintaxis de transferencia no soportada: '+(TSNAME[ts]||ts)+'. Reexporta el estudio sin comprimir o como JPEG Lossless.');
 }

 let mn=Infinity,mx=-Infinity;
 for(let i=0;i<px;i++){const v=raw[i];if(v<mn)mn=v;if(v>mx)mx=v;}
 const nb=4096,hist=new Uint32Array(nb),span=(mx-mn)||1;
 for(let i=0;i<px;i++)hist[Math.min(nb-1,((raw[i]-mn)/span*nb)|0)]++;
 const pick=f=>{let acc=0,t=px*f;for(let i=0;i<nb;i++){acc+=hist[i];if(acc>=t)return mn+i/nb*span;}return mx;};
 const p1=pick(0.005),p99=pick(0.995);

 let wc=parseFloat((ds.string('x00281050')||'').split('\\')[0]);
 let ww=parseFloat((ds.string('x00281051')||'').split('\\')[0]);
 if(!isFinite(wc)||!isFinite(ww)||ww<=0){
  const lo=p1*slope+inter,hi=p99*slope+inter;ww=Math.max(1,hi-lo);wc=(hi+lo)/2;
 }

 let sp=null,spSrc=null;
 const parseSp=s=>{if(!s)return null;const a=s.split('\\').map(parseFloat);
  return (a.length&&isFinite(a[0])&&a[0]>0)?a[0]:null;};
 const ps=parseSp(ds.string('x00280030')),ips=parseSp(ds.string('x00181164'));
 if(ps){sp=ps;spSrc='PixelSpacing (0028,0030)';}
 else if(ips){sp=ips;spSrc='ImagerPixelSpacing (0018,1164)';}
 const mag=parseFloat(ds.string('x00181114')||'');
 if(sp&&isFinite(mag)&&mag>0.5&&mag<3){sp=sp/mag;spSrc+=' ÷ factor de magnificación '+mag;}

 const lat=(ds.string('x00200060')||ds.string('x00200062')||'').trim().toUpperCase();
 const invDefault=photo==='MONOCHROME1';

 return{raw,rows,cols,bits,signed,slope,inter,min:mn,max:mx,p1,p99,wc,ww,
  mmPerPx:sp,spacingSource:spSrc,headless,laterality:lat==='R'?'D':(lat==='L'?'I':null),
  invert:invDefault,ts,tsName:TSNAME[ts]||ts,photo,samples};
};


window.peekDicom=function(u8){
 try{
  const ds=dicomParser.parseDicom(u8,{untilTag:'x7fe00010'});
  const rows=ds.uint16('x00280010'),cols=ds.uint16('x00280011');
  if(!rows||!cols)return null;
  return{rows,cols,
   modality:(ds.string('x00080060')||'').trim(),
   series:(ds.string('x0008103e')||'').trim(),
   study:(ds.string('x00081030')||'').trim(),
   bodyPart:(ds.string('x00180015')||'').trim(),
   laterality:(ds.string('x00200060')||ds.string('x00200062')||'').trim(),
   num:(ds.string('x00200013')||'').trim()};
 }catch(e){return null;}
};

window.renderDicom=function(D,center,width,invert){
 const {raw,rows,cols,slope,inter,min,max}=D;
 const n=max-min+1,lut=new Uint8Array(n);
 const lo=center-width/2,hi=center+width/2;
 for(let i=0;i<n;i++){
  const v=(min+i)*slope+inter;
  let t=(v-lo)/(hi-lo||1);t=t<0?0:(t>1?1:t);
  lut[i]=(invert?1-t:t)*255|0;
 }
 const c=document.createElement('canvas');c.width=cols;c.height=rows;
 const x=c.getContext('2d'),im=x.createImageData(cols,rows),d=im.data;
 for(let i=0,j=0;i<raw.length;i++,j+=4){const g=lut[raw[i]-min];d[j]=d[j+1]=d[j+2]=g;d[j+3]=255;}
 x.putImageData(im,0,0);return c;
};
})();
