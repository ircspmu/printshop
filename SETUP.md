# PrintShop Manager — Google Sheets Setup Guide

This guide connects your PrintShop Manager web app to a live Google Sheets database so every order, customer, payment, and inventory change is saved permanently.

---

## Overview

```
Your Browser  ──fetch()──▶  Apps Script Web App  ──read/write──▶  Google Sheet
(index.html)                   (Code.gs)                          (8 tabs)
```

The app works in **two modes**:

| Mode | When | Data |
|---|---|---|
| **Local Mode** | `WEB_APP_URL` is empty | Sample data in memory only — resets on refresh |
| **Sheets Mode** | `WEB_APP_URL` is filled in | All data saved to Google Sheets permanently |

---

## Step 1 — Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a **new blank spreadsheet**.
2. Name it something like **PrintShop Manager DB**.
3. Copy the **Spreadsheet ID** from the URL:
   ```
   https://docs.google.com/spreadsheets/d/  ►COPY_THIS_PART◄  /edit
   ```
   You won't need to paste this anywhere — the Apps Script picks it up automatically because it runs inside the same spreadsheet.

---

## Step 2 — Open the Apps Script Editor

1. Inside your new Google Sheet, click **Extensions → Apps Script**.
2. A new browser tab opens with the script editor.
3. Delete any existing code in the editor (the default `function myFunction() {}`).

---

## Step 3 — Paste the Backend Code

1. Open the file `Code.gs` from your `printshop/` project folder.
2. Copy its **entire contents**.
3. Paste it into the Apps Script editor, replacing everything.
4. Click the **💾 Save** icon (or press `Ctrl+S` / `Cmd+S`).
5. Name the project **PrintShop Manager** when prompted.

---

## Step 4 — Initialise the Sheets (create all 8 tabs + seed data)

1. In the Apps Script editor, find the function dropdown at the top — it shows `doGet` or similar.
2. Change it to **`initAllSheets`**.
3. Click **▶ Run**.
4. A permissions dialog will appear — click **Review permissions → Allow**.
   - You may see a warning "Google hasn't verified this app" — click **Advanced → Go to PrintShop Manager (unsafe)** and allow.
5. Wait for the function to finish (a few seconds).
6. Switch back to your Google Sheet tab — you should now see **8 new tabs**:
   `Orders · Customers · Products · Inventory · Payments · Coupons · PriceList · PosProducts`
   each with a blue header row and sample data already filled in.

---

## Step 5 — Deploy as a Web App

1. Back in the Apps Script editor, click **Deploy → New deployment**.
2. Click the **⚙️ gear icon** next to "Select type" and choose **Web app**.
3. Fill in the settings:

   | Setting | Value |
   |---|---|
   | Description | PrintShop Manager API |
   | Execute as | **Me** |
   | Who has access | **Anyone** |

4. Click **Deploy**.
5. Copy the **Web App URL** — it looks like:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```

> **Keep this URL private.** Anyone with it can read and write your sheet data.

---

## Step 6 — Paste the URL into config.js

1. Open `printshop/js/config.js` in your code editor.
2. Paste your Web App URL into the `WEB_APP_URL` field:

```js
const GSHEET_CONFIG = {
  WEB_APP_URL: 'https://script.google.com/macros/s/AKfycb.../exec',
  USE_LOCAL_FALLBACK: true,
};
```

3. Save the file.

---

## Step 7 — Test the connection

1. Open `printshop/index.html` in your browser (or visit your GitHub Pages URL).
2. The loading screen appears briefly.
3. Once loaded, the sidebar footer should show **● Google Sheets** in green.
4. A success toast "Connected to Google Sheets ✓" appears.
5. Try creating a new Print Job — then open your Google Sheet and confirm the new row appears in the **Orders** tab.

---

## Updating the Web App After Code Changes

If you ever edit `Code.gs`, you must **redeploy** to apply changes:

1. Apps Script editor → **Deploy → Manage deployments**.
2. Click the ✏️ pencil on your existing deployment.
3. Change **Version** to **New version**.
4. Click **Deploy**.

The Web App URL stays the same — no need to update `config.js`.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Failed to load data" on boot | Check that `WEB_APP_URL` in `config.js` is correct and not empty |
| "Sync failed" toast after saving | Redeploy the Web App (Step 5). The old deployment may be cached |
| Sheet tabs not created | Run `initAllSheets` again from the Apps Script editor |
| CORS / fetch error in browser console | Make sure **Who has access** is set to **Anyone** in the deployment settings |
| Data appears but doesn't save | Confirm **Execute as: Me** and that your Google account has edit access to the Sheet |
| "Google hasn't verified this app" warning | This is normal for personal scripts. Click **Advanced → Go to … (unsafe)** to allow |

---

## Deploy the Web App to GitHub Pages

```bash
cd "/Users/itu/Documents/dprints/Photo builder/printshop"

git init
git add .
git commit -m "feat: PrintShop Manager with Google Sheets backend"
git remote add origin https://github.com/YOUR_USERNAME/printshop-manager.git
git push -u origin main
```

Then in GitHub → **Settings → Pages → Source: main / (root)** → Save.

Live at: `https://YOUR_USERNAME.github.io/printshop-manager/`

> The `.nojekyll` file is already included — GitHub Pages will serve all files correctly.

---

## File Reference

```
printshop/
├── index.html          ← Main app entry point
├── Code.gs             ← Paste this into Google Apps Script
├── SETUP.md            ← This file
├── .nojekyll           ← Required for GitHub Pages
├── css/
│   └── style.css
└── js/
    ├── config.js       ← ★ Paste your WEB_APP_URL here
    ├── sheets.js       ← Google Sheets API client
    ├── data.js         ← DB store, helpers, optimistic write helpers
    ├── app.js          ← Router, boot sequence, loading screen
    ├── dashboard.js
    ├── orders.js
    ├── pos.js
    ├── products.js
    ├── inventory.js
    ├── customers.js
    ├── payments.js
    ├── analytics.js
    ├── coupons.js
    └── pricelist.js
```
