# Google Sheets + Drive Registration Setup

This folder contains the ready-to-paste Google Apps Script backend (`Code.gs`) for storing workshop registrations and payment screenshots with zero server cost.

## 5-Step Setup

1. **Create a Google Sheet** for registrations (e.g., `SIET Synopsys Workshop 2027 — Registrations`).
2. **Create a Google Drive Folder** where payment screenshots will be saved. Copy its **Folder ID** from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
3. In your Google Sheet, click **Extensions → Apps Script**. Replace the default code with [`Code.gs`](./Code.gs) and update:
   - `DRIVE_FOLDER_ID` with your Drive Folder ID.
   - Optionally set `SEND_CONFIRMATION_EMAIL: true` if you want automatic emails sent to registrants.
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Click **Deploy**, authorize permissions, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
5. Paste that URL into `src/data/workshop.js` at `registration.webhookUrl`.

## Important Note on CORS
When submitting from the browser to a Google Apps Script web app, the frontend sends the JSON payload with `Content-Type: text/plain;charset=utf-8` so Google accepts it without a failing CORS preflight. The script parses `e.postData.contents` with `JSON.parse()` and returns `{ ok: true, regId, totalFee, ... }`.

If `registration.webhookUrl` is left empty, the website runs cleanly in **Demo Mode** and clearly labels the confirmation pass as a local preview so organizers can test every step before going live.
