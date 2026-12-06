
const SHEET_ID = '1b5rOqMwq0C8P94GTwUQVRwmBaT1lS02SjjtfWPJfkgQ';
const ASSET_FILE_ID = '1PkRLv6kQh2QHIPS1ixVCMD4Jli33-T7x';

// ==========================================
// LOAD LANDING PAGE AND GOOGLE DRIVE IMAGES
// ==========================================

function doGet() {
  const assetFile = DriveApp.getFileById(ASSET_FILE_ID);

  const assets = JSON.parse(
    assetFile.getBlob().getDataAsString('UTF-8')
  );

  const template = HtmlService
    .createTemplateFromFile('Index')
    .getRawContent();

  const html = template.replace(
    /__LANELLO_IMAGE_\d{3}__/g,
    function(key) {
      const image = assets[key];

      if (
        typeof image !== 'string' ||
        !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)
      ) {
        throw new Error('Invalid or missing image: ' + key);
      }

      return image;
    }
  );

  return HtmlService.createHtmlOutput(html)
    .setTitle('Lanello Heights | The Art of Living Well')
    .addMetaTag(
      'viewport',
      'width=device-width, initial-scale=1'
    );
}

// ==========================================
// GOOGLE SHEETS DATABASE
// ==========================================

function inquirySheet_() {
  if (!SHEET_ID) {
    throw new Error('Configure SHEET_ID first.');
  }

  const ss = SpreadsheetApp.openById(SHEET_ID);

  const sheet =
    ss.getSheetByName('Lanello Leads') ||
    ss.insertSheet('Lanello Leads');

  if (!sheet.getLastRow()) {
    sheet.appendRow([
      'Date',
      'Email',
      'Contact number',
      'Consent',
      'First name',
      'Surname',
      'Address',
      'Preferred model'
    ]);
  } else {
    sheet.getRange(1, 5, 1, 4).setValues([
      [
        'First name',
        'Surname',
        'Address',
        'Preferred model'
      ]
    ]);
  }

  return sheet;
}

// ==========================================
// INITIALIZE DATABASE
// ==========================================

function setupSheet() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = inquirySheet_();
    Logger.log('Ready: ' + sheet.getName());
  } finally {
    lock.releaseLock();
  }
}

// ==========================================
// SUBMIT PROPERTY INQUIRY
// ==========================================

function submitInquiry(data) {
  data = data || {};

  const email = String(data.email || '').trim();
  const phone = String(data.phone || '').trim();

  const firstName = String(
    data.firstName || ''
  ).trim();

  const surname = String(
    data.surname || ''
  ).trim();

  const address = String(
    data.address || ''
  ).trim();

  const model = String(
    data.preferredModel || ''
  );

  if (
    !firstName ||
    firstName.length > 80 ||
    !surname ||
    surname.length > 80 ||
    !address ||
    address.length > 200 ||
    !['Brenda', 'Chelsea', 'Undecided'].includes(model)
  ) {
    throw new Error('Please complete inquiry details.');
  }

  const digits = phone.replace(/\D/g, '');

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^\+?[\d\s().-]+$/.test(phone) ||
    digits.length < 7 ||
    digits.length > 15 ||
    phone.length > 25 ||
    data.consent !== true
  ) {
    throw new Error(
      'Please enter valid contact details and consent.'
    );
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const sheet = inquirySheet_();
    const row = sheet.getLastRow() + 1;

    const safe = v =>
      /^[=+\-@]/.test(v) ? "'" + v : v;

    sheet.getRange(row, 2, 1, 7)
      .setNumberFormat('@');

    sheet.getRange(row, 1, 1, 8).setValues([
      [
        new Date(),
        safe(email),
        safe(phone),
        'Yes',
        safe(firstName),
        safe(surname),
        safe(address),
        model
      ]
    ]);

    return true;

  } finally {
    lock.releaseLock();
  }
}

// ==========================================
// EXTERNAL API INQUIRY ENDPOINT
// ==========================================

function doPost(e) {
  const reply = obj =>
    ContentService
      .createTextOutput(JSON.stringify(obj))
      .setMimeType(ContentService.MimeType.JSON);

  try {
    const body = JSON.parse(e.postData.contents);

    const secret = PropertiesService
      .getScriptProperties()
      .getProperty('INQUIRY_SECRET');

    if (!secret || body.secret !== secret) {
      return reply({ ok: false });
    }

    return reply({
      ok: submitInquiry(body.data) === true
    });

  } catch (err) {
    return reply({ ok: false });
  }
}

// ==========================================
// TEST GOOGLE DRIVE IMAGE CONNECTION
// ==========================================

function testImageAssets() {
  const file = DriveApp.getFileById(ASSET_FILE_ID);

  const assets = JSON.parse(
    file.getBlob().getDataAsString('UTF-8')
  );

  Logger.log('Connected to: ' + file.getName());
  Logger.log('Total images: ' + Object.keys(assets).length);

  const template = HtmlService
    .createTemplateFromFile('Index')
    .getRawContent();

  const keys = [
    ...new Set(
      template.match(/__LANELLO_IMAGE_\d{3}__/g) || []
    )
  ];

  if (!keys.length) {
    throw new Error(
      'No image placeholders found. Use the optimized Index.html.'
    );
  }

  const missing = keys.filter(
    key =>
      typeof assets[key] !== 'string' ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(assets[key])
  );

  if (missing.length) {
    throw new Error(
      'Missing or invalid images: ' + missing.join(', ')
    );
  }

  Logger.log('All required image assets are ready.');
}

// ==========================================
// TEST GOOGLE SHEETS DATABASE
// ==========================================

function testDatabase() {
  const result = submitInquiry({
    firstName: 'Test',
    surname: 'Customer',
    address: 'General Trias, Cavite',
    email: 'test@example.com',
    phone: '09123456789',
    preferredModel: 'Brenda',
    consent: true
  });

  Logger.log(result);
}
