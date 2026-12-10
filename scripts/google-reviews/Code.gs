/**
 * RABAT HALL — LIVE REVIEWS BACKEND (Google Sheets as the database)
 * ---------------------------------------------------------------------------
 * Paste this file into your Google Sheet:
 *   Extensions ▸ Apps Script ▸ replace Code.gs content ▸ Save
 * then:
 *   Deploy ▸ New deployment ▸ Type: Web app
 *     - Execute as: Me
 *     - Who has access: Anyone
 *   Copy the /exec URL → that is VITE_REVIEWS_API_URL
 *
 * Sheet tab "Reviews" columns (row 1 = headers, created automatically):
 *   Timestamp | Name | Event | Date | Rating | Message | Status
 *
 * MODERATION: new reviews land with Status = "pending".
 * Flip a cell to "approved" and it appears on the website on next load.
 * Delete the row to reject it.
 */

const SHEET_NAME = 'Reviews';
const HEADERS = ['Timestamp', 'Name', 'Event', 'Date', 'Rating', 'Message', 'Status'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#4A1A25').setFontColor('#F0D98C');
    sh.setFrozenRows(1);
  }
  return sh;
}

function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET — public feed of approved reviews, newest first.
 * Called by the site on page load.
 */
function doGet() {
  try {
    const values = sheet_().getDataRange().getValues();
    if (values.length < 2) return respond_({ ok: true, reviews: [] });

    const head = values.shift().map(function (h) { return String(h).trim().toLowerCase(); });
    const col = function (name) { return head.indexOf(name); };
    const iName = col('name');
    const iEvent = col('event');
    const iDate = col('date');
    const iRating = col('rating');
    const iMsg = col('message');
    const iStatus = col('status');

    const reviews = [];
    for (let r = values.length - 1; r >= 0; r -= 1) {
      const row = values[r];
      const status = String(row[iStatus] || '').trim().toLowerCase();
      if (status !== 'approved') continue;
      const name = String(row[iName] || '').trim();
      const message = String(row[iMsg] || '').trim();
      if (!name || !message) continue;
      reviews.push({
        id: r + 2, // sheet row number
        name: name.slice(0, 80),
        event: String(row[iEvent] || '').trim().slice(0, 80) || 'GUEST REVIEW',
        date: String(row[iDate] || '').trim().slice(0, 40) || 'Recent',
        rating: Math.min(5, Math.max(1, Number(row[iRating]) || 5)),
        message: message.slice(0, 1200),
      });
    }
    return respond_({ ok: true, reviews: reviews });
  } catch (err) {
    return respond_({ ok: false, error: String(err), reviews: [] });
  }
}

/**
 * POST — receives a new review from the website.
 * The site sends the JSON as text/plain on purpose: Apps Script web apps
 * cannot answer the CORS preflight (OPTIONS) that application/json triggers.
 */
function doPost(e) {
  try {
    let payload = {};
    try {
      payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    } catch (ignore) {
      payload = {};
    }

    // honeypot — real visitors never see or fill this field
    if (payload.website) return respond_({ ok: true, pending: true });

    const name = String(payload.name || '').trim().slice(0, 80);
    const message = String(payload.quote || payload.message || '').trim().slice(0, 1200);
    if (name.length < 2 || message.length < 10) {
      return respond_({ ok: false, error: 'Name or message too short' });
    }

    const event = String(payload.event || '').trim().slice(0, 80) || 'EVENT NOT STATED';
    const date = String(payload.date || '').trim().slice(0, 40) || 'Recent';
    const rating = Math.min(5, Math.max(1, Number(payload.rating) || 5));

    sheet_().appendRow([new Date(), name, event, date, rating, message, 'pending']);
    return respond_({ ok: true, pending: true });
  } catch (err) {
    return respond_({ ok: false, error: String(err) });
  }
}
