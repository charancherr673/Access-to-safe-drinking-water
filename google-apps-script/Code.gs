/**
 * AQUAGUARD Community Service Project — Google Apps Script Backend
 * Stores and tracks water complaints in Google Sheets.
 *
 * Deployment:
 * 1. Create a Google Sheet and open Extensions -> Apps Script.
 * 2. Paste this code and save.
 * 3. Deploy -> New deployment -> Web app.
 * 4. Execute as: Me | Who has access: Anyone.
 * 5. Copy the Web App URL into APPS_SCRIPT_URL in js/features.js.
 */

const SHEET_NAME = 'Complaints';
const HEADERS = [
  'Complaint ID',
  'Full Name',
  'Mobile Number',
  'Village',
  'Category',
  'Description',
  'Status',
  'Submitted At',
  'Updated At'
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const complaintId = String(data.complaintId || '').trim();
    const fullName = String(data.fullName || '').trim();
    const mobile = String(data.mobile || '').trim();
    const village = String(data.village || '').trim();
    const category = String(data.category || '').trim();
    const description = String(data.description || '').trim();
    const nowIso = String(data.submittedAt || new Date().toISOString());

    if (!complaintId || !fullName || !mobile || !village || !category || !description) {
      return jsonResponse({ success: false, error: 'Missing required complaint fields.' });
    }

    const sheet = getOrCreateSheet();
    sheet.appendRow([
      complaintId,
      fullName,
      mobile,
      village,
      category,
      description,
      'Pending',
      nowIso,
      nowIso
    ]);

    return jsonResponse({
      success: true,
      complaintId: complaintId,
      status: 'Pending'
    });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || '').trim().toLowerCase();

    if (action !== 'track') {
      return jsonResponse({
        success: true,
        service: 'AQUAGUARD Complaint API',
        message: 'Use ?action=track&id=AQG-... to look up a complaint.'
      });
    }

    const searchId = String(params.id || '').trim().toUpperCase();
    if (!searchId) {
      return jsonResponse({ success: false, error: 'Complaint ID is required.' });
    }

    const sheet = getOrCreateSheet();
    const rows = sheet.getDataRange().getValues();

    for (let i = 1; i < rows.length; i++) {
      const rowId = String(rows[i][0] || '').trim().toUpperCase();
      if (rowId === searchId) {
        return jsonResponse({
          success: true,
          found: true,
          complaint: {
            id: String(rows[i][0]),
            fullName: String(rows[i][1]),
            village: String(rows[i][3]),
            category: String(rows[i][4]),
            description: String(rows[i][5]),
            status: String(rows[i][6] || 'Pending'),
            submittedAt: String(rows[i][7] || ''),
            updatedAt: String(rows[i][8] || '')
          }
        });
      }
    }

    return jsonResponse({ success: true, found: false });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}
