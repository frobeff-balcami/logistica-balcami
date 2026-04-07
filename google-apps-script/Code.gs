function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var action = body.action;

    if (action === 'markTaskDone') {
      return markTaskDone(body);
    }

    if (action === 'createDeviation') {
      return createDeviation(body);
    }

    return jsonResponse({ ok: false, error: 'Acción no reconocida.' });
  } catch (error) {
    return jsonResponse({ ok: false, error: String(error) });
  }
}

function markTaskDone(body) {
  var spreadsheet = SpreadsheetApp.openById('1XrWrRznjT7geN7kvR_L2yuTnthLAULTyr0JEaQVq7_o');
  var sheet = spreadsheet.getSheets()[0];

  // Columna J = Estado (índice 10)
  sheet.getRange(body.rowIndex, 10).setValue(body.estado || 'SI');
  return jsonResponse({ ok: true });
}

function createDeviation(body) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName('Desvios') || spreadsheet.insertSheet('Desvios');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Fecha', 'Usuario', 'Descripcion', 'Imagen Base64']);
  }

  sheet.appendRow([
    body.createdAt || new Date().toISOString(),
    body.usuario || 'Sin nombre',
    body.descripcion || '',
    body.imageBase64 || ''
  ]);

  return jsonResponse({ ok: true });
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
