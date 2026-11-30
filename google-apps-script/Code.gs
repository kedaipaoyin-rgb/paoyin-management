/**
 * PAOYIN MANAGEMENT - Google Apps Script starter
 * Deploy as Web App only after creating the spreadsheet and setting SHEET_ID.
 * Protect this endpoint before using with real business data.
 */
const SHEET_ID = 'GANTI_DENGAN_ID_GOOGLE_SPREADSHEET';
const ALLOWED_SHEETS = ['TRANSAKSI'];

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    if (!ALLOWED_SHEETS.includes(payload.sheet)) throw new Error('Sheet tidak diizinkan');
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(payload.sheet);
    if (!sheet) throw new Error('Sheet tidak ditemukan');
    if (payload.sheet === 'TRANSAKSI') {
      sheet.appendRow([new Date(), payload.transaction_id || '', payload.total || 0,
        payload.payment_method || '', JSON.stringify(payload.items || [])]);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}
function doGet() {
  return json({ app: 'PAOYIN MANAGEMENT', status: 'ready', note: 'Endpoint starter; configure Sheet ID and access protection.' });
}
function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}