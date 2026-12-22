# CSP Website — Access to Safe Drinking Water

A responsive, static website documenting the Community Service Project on access to safe drinking water in Rebala Village, Andhra Pradesh.

## Contents
- `index.html` — all website sections (including Complaint Portal and Offline Chatbot)
- `css/style.css` — responsive dark-theme styling
- `css/features.css` — styling for Raise/Track Complaint portal and Offline Chatbot
- `js/script.js` — navigation, scroll progress, timeline and photo lightbox
- `js/features.js` — complaint validation, ID generation, Google Sheets sync, tracking, and offline chatbot
- `data/chatbot-knowledge.json` — offline chatbot knowledge base
- `google-apps-script/Code.gs` — Google Apps Script backend for Google Sheets storage & tracking
- `assets/images/` — five photographs extracted from the supplied CSP PDF

## Run locally
Open `index.html` in a modern browser. No backend, API key, build step or package installation is required.

## Deploy with GitHub Pages
1. Create or open a GitHub repository.
2. Upload the contents of this folder (keep `index.html` in the repository root).
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the branch (usually `main`) and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site.

All local assets use relative paths, so the site works from a GitHub Pages project URL. The website intentionally contains no external site links or embedded map service.

## Connect Google Sheets (Optional Cloud Backend)
1. Create a new Google Sheet.
2. Open **Extensions → Apps Script**.
3. Copy the contents of `google-apps-script/Code.gs` into the script editor and save.
4. Click **Deploy → New deployment → Web app**.
5. Set **Execute as** to **Me** and **Who has access** to **Anyone**, then deploy and authorize.
6. Copy the generated Web App URL and paste it into `APPS_SCRIPT_URL` in `js/features.js`.
7. To update a complaint status, edit the **Status** column in the `Complaints` sheet to `Pending`, `In Progress`, or `Resolved`.

## Photo provenance
The five gallery images are extracted from the provided original CSP report PDF, pages 16, 19, 23, 27 and 35. They are not AI-generated or stock photographs.
