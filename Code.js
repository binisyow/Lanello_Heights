const SHEET_ID = '1b5rOqMwq0C8P94GTwUQVRwmBaT1lS02SjjtfWPJfkgQ';
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Lanello Heights | The Art of Living Well')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function inquirySheet_() {
  if (!SHEET_ID || SHEET_ID === 'PASTE_YOUR_SPREADSHEET_ID_HERE') throw new Error('Configure SHEET_ID first.');
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('Lanello Leads') || ss.insertSheet('Lanello Leads');
  if (!sheet.getLastRow()) sheet.appendRow(['Date','Email','Contact number','Consent']);
  return sheet;
}
function setupSheet() {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { const sheet = inquirySheet_(); Logger.log('Ready: ' + sheet.getName()); }
  finally { lock.releaseLock(); }
}
function submitInquiry(data) {
  data = data || {};
  const email = String(data.email || '').trim();
  const phone = String(data.phone || '').trim();
  const digits = phone.replace(/\D/g,'');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+?[\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15 || phone.length > 25 || data.consent !== true) throw new Error('Please enter valid contact details and consent.');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sheet = inquirySheet_();
    const row = sheet.getLastRow() + 1;
    const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;
    sheet.getRange(row,2,1,2).setNumberFormat('@');
    sheet.getRange(row,1,1,4).setValues([[new Date(),safe(email),safe(phone),'Yes']]);
    return true;
  } finally { lock.releaseLock(); }
}
