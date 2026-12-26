/**
 * Google Apps Script Backend — SIET EE (VDT) Synopsys Backend Workshop
 *
 * Saves registrations into a Google Sheet, uploads payment screenshots
 * into a Google Drive folder, generates a unique Registration ID, and
 * optionally sends a confirmation email.
 *
 * Deploy as Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 */

const CONFIG = {
  SHEET_NAME: 'Registrations',
  DRIVE_FOLDER_ID: 'REPLACE_WITH_GOOGLE_DRIVE_FOLDER_ID',
  SEND_CONFIRMATION_EMAIL: false, // Set to true after authorizing GmailApp
  EVENT_NAME: 'Synopsys Backend Workshop (dc_shell & icc2_shell)',
  EVENT_DATES: '21 & 22 January 2027',
  EVENT_VENUE: 'Department of EE (VDT), SIET Coimbatore',
  BASE_FEE: 1000,
  ACCOMMODATION_FEE: 500,
};

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
    sheet.appendRow([
      'Timestamp',
      'Registration ID',
      'Full Name',
      'Email',
      'Phone',
      'Category',
      'Organization',
      'Detail / Role',
      'Need Accommodation',
      'Total Fee (INR)',
      'UPI Transaction ID',
      'Screenshot URL',
      'Verification Status',
    ]);
    sheet.getRange(1, 1, 1, 13).setFontWeight('bold').setBackground('#5A2982').setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function generateRegId(sheet) {
  const nextNum = Math.max(1, sheet.getLastRow());
  const padded = String(nextNum).padStart(4, '0');
  const random = Math.floor(10 + Math.random() * 90);
  return `SIET-SYN27-${padded}${random}`;
}

function saveScreenshotToDrive(base64Data, mimeType, fileName, regId) {
  if (!base64Data || CONFIG.DRIVE_FOLDER_ID === 'REPLACE_WITH_GOOGLE_DRIVE_FOLDER_ID') {
    return base64Data ? 'Drive folder ID not configured' : 'No file uploaded';
  }
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const decoded = Utilities.base64Decode(cleanBase64);
  const safeName = `${regId}_${(fileName || 'payment.png').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const blob = Utilities.newBlob(decoded, mimeType || 'image/png', safeName);
  const folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function sendConfirmationEmail(data, regId, totalFee) {
  if (!CONFIG.SEND_CONFIRMATION_EMAIL || !data.email) return;
  const subject = `Registration Received: ${CONFIG.EVENT_NAME} [${regId}]`;
  const body = [
    `Hello ${data.fullName},`,
    '',
    `We have received your registration for ${CONFIG.EVENT_NAME}.`,
    '',
    `Registration ID: ${regId}`,
    `Dates: ${CONFIG.EVENT_DATES}`,
    `Venue: ${CONFIG.EVENT_VENUE}`,
    `Category: ${data.category}`,
    `Accommodation: ${data.needAccommodation === 'Yes' ? 'Yes (+INR 500)' : 'No'}`,
    `Total Fee: INR ${totalFee}`,
    `UPI Reference / UTR: ${data.upiTransactionId}`,
    '',
    'Your payment is queued for verification by the EE (VDT) organizing team. You will receive a verified confirmation before the workshop.',
    '',
    'Regards,',
    'Department of Electronics Engineering (VLSI Design and Technology)',
    'Sri Shakthi Institute of Engineering and Technology, Coimbatore',
  ].join('\n');

  MailApp.sendEmail(data.email, subject, body);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const payload = JSON.parse(e.postData.contents);

    const sheet = getOrCreateSheet();
    const regId = generateRegId(sheet);

    const needAccommodation = payload.needAccommodation === 'Yes' ? 'Yes' : 'No';
    const totalFee =
      CONFIG.BASE_FEE + (needAccommodation === 'Yes' ? CONFIG.ACCOMMODATION_FEE : 0);

    const screenshotUrl = saveScreenshotToDrive(
      payload.screenshotBase64,
      payload.screenshotMimeType,
      payload.screenshotFileName,
      regId
    );

    sheet.appendRow([
      new Date().toISOString(),
      regId,
      String(payload.fullName || '').trim(),
      String(payload.email || '').trim(),
      String(payload.phone || '').trim(),
      String(payload.category || '').trim(),
      String(payload.organization || '').trim(),
      String(payload.roleDetail || '').trim(),
      needAccommodation,
      totalFee,
      String(payload.upiTransactionId || '').trim(),
      screenshotUrl,
      'Pending Verification',
    ]);

    sendConfirmationEmail(payload, regId, totalFee);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        regId,
        totalFee,
        needAccommodation,
        screenshotUrl,
        timestamp: new Date().toISOString(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({
        ok: false,
        error: err && err.message ? err.message : 'Unable to save registration',
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: 'SIET EE (VDT) Synopsys Backend Workshop Registration Webhook',
      eventDates: CONFIG.EVENT_DATES,
    })
  ).setMimeType(ContentService.MimeType.JSON);
}
