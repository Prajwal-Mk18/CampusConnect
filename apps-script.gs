// Paste into Google Sheet > Extensions > Apps Script (NOT part of the Vercel deploy).
// Project Settings > Script properties: add TOKEN = <your secret, same as SHEETS_TOKEN in Vercel>
const HEADERS = ["Reference", "Registered At", "Name", "USN", "Email", "Phone",
                 "Department", "Year", "Event", "Mode", "Additional Requirements"];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("TOKEN");
    if (!secret || body.token !== secret) return out({ success: false, message: "Unauthorized" });

    const d = body.data;
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
    sheet.appendRow([d.reference, d.submittedAt, d.fullName, d.usn, d.email, d.phone,
                     d.department, d.year, d.event, d.attendance, d.comments]);
    return out({ success: true });
  } catch (err) {
    return out({ success: false, message: String(err) });
  }
}
function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
