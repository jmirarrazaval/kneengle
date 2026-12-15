/** Kneengle - receptor de datos del estudio
 *  Implementar como aplicacion web: ejecutar como uno mismo, acceso para cualquier usuario.
 *  Reemplazar SS_ID por el id de la hoja de calculo de destino.
 *
 *  Tres hojas en la misma planilla:
 *    casos        -> mediciones y planificacion hechas con Kneengle
 *    tradicional  -> brazo manual del estudio, medido en el visor
 *    asistido     -> brazo asistido del estudio, once puntos
 *  tradicional y asistido tienen las mismas columnas, para poder apilarlas.
 *  La pagina que envia indica cual con el campo "hoja". Si no lo manda, va a casos.
 *
 *  El orden de las columnas de "casos" no se toca: las filas ya guardadas se
 *  desalinearian. Lo que haga falta agregar en el futuro va al final de la lista.
 */

var SS_ID = 'PON_AQUI_EL_ID_DE_TU_HOJA';

var HOJAS = {
  casos: ['id','fecha','seudonimo','observador','lado','modo','version',
    'mLDFA','mMPTA','JLCA','HKA','MAD','JLO','WBL','anchoPlatilloMm',
    'tecnica','rutaAkuma','objetivo','correccionGrados','cunaMm','largoCorteMm',
    'puenteOseoMm','alturaBisagraMm','notas','puntos'],
  tradicional: ['id','fecha','seudonimo','observador','sesion','lado','metodo','version',
    'mLDFA','mMPTA','JLCA','HKA','MAD','JLO','WBL','anchoPlatilloMm',
    'segundos','notas','puntos'],
  asistido: ['id','fecha','seudonimo','observador','sesion','lado','metodo','version',
    'mLDFA','mMPTA','JLCA','HKA','MAD','JLO','WBL','anchoPlatilloMm',
    'segundos','notas','puntos']
};

/** Devuelve la hoja lista para escribir, o lanza si la cabecera no calza. */
function hoja_(nombre) {
  var cols = HOJAS[nombre];
  var ss = SpreadsheetApp.openById(SS_ID);
  var s = ss.getSheetByName(nombre);
  if (!s) s = ss.insertSheet(nombre);
  var n = s.getLastRow();
  if (n === 0) {
    s.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    s.setFrozenRows(1);
    return s;
  }
  var cab = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getValues()[0];
  while (cab.length && cab[cab.length - 1] === '') cab.pop();
  if (cab.join('|') === cols.join('|')) return s;
  if (n === 1) {
    /* solo cabecera y no calza: se puede reescribir sin perder datos */
    s.getRange(1, 1, 1, s.getLastColumn()).clearContent();
    s.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    s.setFrozenRows(1);
    return s;
  }
  throw new Error('la cabecera de la hoja ' + nombre + ' no calza con el script: tiene ' +
    cab.length + ' columnas y el script espera ' + cols.length +
    '. Revisala antes de seguir guardando.');
}

function salida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(25000); }
  catch (err) { return salida_({ok: false, error: 'ocupado'}); }
  try {
    var d = JSON.parse(e.postData.contents);
    if (!d.id) return salida_({ok: false, error: 'falta id'});
    var nombre = d.hoja || 'casos';
    var cols = HOJAS[nombre];
    if (!cols) return salida_({ok: false, error: 'hoja desconocida: ' + nombre});
    var s = hoja_(nombre);
    var fila = cols.map(function (c) {
      return (d[c] === undefined || d[c] === null) ? '' : d[c];
    });
    var n = s.getLastRow();
    var ids = n > 1 ? s.getRange(2, 1, n - 1, 1).getValues() : [];
    var i = -1;
    for (var k = 0; k < ids.length; k++) {
      if (String(ids[k][0]) === String(d.id)) { i = k; break; }
    }
    if (i >= 0) {
      s.getRange(i + 2, 1, 1, cols.length).setValues([fila]);
      return salida_({ok: true, accion: 'actualizado', hoja: nombre, fila: i + 2});
    }
    s.appendRow(fila);
    return salida_({ok: true, accion: 'agregado', hoja: nombre, fila: s.getLastRow()});
  } catch (err) {
    return salida_({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  var nombres = Object.keys(HOJAS);
  var filas = {}, avisos = [];
  for (var i = 0; i < nombres.length; i++) {
    try { filas[nombres[i]] = Math.max(0, hoja_(nombres[i]).getLastRow() - 1); }
    catch (err) { filas[nombres[i]] = null; avisos.push(String(err.message || err)); }
  }
  return salida_({ok: true, servicio: 'kneengle', version: 2,
    hojas: nombres, filas: filas, avisos: avisos});
}
