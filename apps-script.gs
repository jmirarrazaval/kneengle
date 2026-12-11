/** Planificador de osteotomias de rodilla - receptor de datos
 *  Implementar como aplicacion web: ejecutar como uno mismo, acceso para cualquier usuario.
 *  Reemplazar SS_ID por el id de la hoja de calculo de destino.
 */

var SS_ID = 'PON_AQUI_EL_ID_DE_TU_HOJA';
var HOJA  = 'casos';

var COLS = ['id','fecha','seudonimo','observador','lado','modo','version',
  'mLDFA','mMPTA','JLCA','HKA','MAD','JLO','WBL','anchoPlatilloMm',
  'tecnica','rutaAkuma','objetivo','correccionGrados','cunaMm','largoCorteMm',
  'puenteOseoMm','alturaBisagraMm','notas','puntos'];

function hoja_() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var s = ss.getSheetByName(HOJA);
  if (!s) s = ss.insertSheet(HOJA);
  if (s.getLastRow() === 0) {
    s.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    s.setFrozenRows(1);
  }
  return s;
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
    var s = hoja_();
    var fila = COLS.map(function (c) {
      return (d[c] === undefined || d[c] === null) ? '' : d[c];
    });
    var n = s.getLastRow();
    var ids = n > 1 ? s.getRange(2, 1, n - 1, 1).getValues() : [];
    var i = -1;
    for (var k = 0; k < ids.length; k++) {
      if (String(ids[k][0]) === String(d.id)) { i = k; break; }
    }
    if (i >= 0) {
      s.getRange(i + 2, 1, 1, COLS.length).setValues([fila]);
      return salida_({ok: true, accion: 'actualizado', fila: i + 2});
    }
    s.appendRow(fila);
    return salida_({ok: true, accion: 'agregado', fila: s.getLastRow()});
  } catch (err) {
    return salida_({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  var s = hoja_();
  return salida_({ok: true, servicio: 'planificador de osteotomias',
    columnas: COLS.length, filas: Math.max(0, s.getLastRow() - 1)});
}
