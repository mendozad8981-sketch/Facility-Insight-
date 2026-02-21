# Facility Insight - Digital Product Website

A simple, beginner-friendly static website for selling school facility maintenance checklists.

## Project structure

- `index.html` - Homepage
- `product.html` - Product details, buy button placeholder, and checklist generator form
- `styles.css` - Shared styling for both pages
- `script.js` - Mobile menu, footer year, buy placeholder behavior, and PDF generator logic
- `server/gumroad-webhook-server.js` - Backend webhook receiver that emails checklist PDFs after Gumroad purchases
- `package.json` - Dependencies and scripts for webhook delivery system
- `.env.example` - Environment variable template for webhook + email setup

## Run the website locally

Because this is plain HTML/CSS/JS, you can open `index.html` directly in a browser.

Or run a local server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Checklist generator tool (on product page)

On the product page, users can input:

- School type
- Cleaning frequency
- Staffing level

Then click **Generate Printable PDF** to download a checklist PDF customized for those selections.

## Gumroad auto-send system (purchase -> email PDF)

This project now includes a webhook server that automatically:

1. Receives a Gumroad purchase webhook.
2. Generates a customized checklist PDF.
3. Emails the PDF attachment to the buyer.

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Copy and edit:

```bash
cp .env.example .env
```

Set these values:

- `GUMROAD_WEBHOOK_SECRET`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `FROM_EMAIL`

### 3) Start webhook server

```bash
export $(cat .env | xargs)
npm run start:webhook
```

Server endpoint:

- `POST /webhook/gumroad`
- health check: `GET /health`

### 4) Connect Gumroad webhook

In Gumroad product settings:

1. Go to your product **Settings** -> **Advanced** -> **Ping/Webhook URL**.
2. Set webhook URL to:
   - `https://your-domain.com/webhook/gumroad`
3. Set Gumroad webhook secret/password to match `GUMROAD_WEBHOOK_SECRET`.
4. (Optional) Add custom checkout fields with exact names:
   - `school_type`
   - `cleaning_frequency`
   - `staffing_level`

If those custom fields are not provided, defaults are used.

## How to update later

- Change product title/price text in `product.html`.
- Edit feature sections in `index.html`.
- Adjust colors and spacing in `styles.css` under `:root` variables.
- Replace the placeholder `alert` in `script.js` with a real checkout link.
- Update frontend checklist logic in `script.js`:
  - `baseTasks`
  - `frequencyAdjustments`
  - `staffingAdjustments`
- Update auto-emailed PDF template in `server/gumroad-webhook-server.js` (function: `generateChecklistPdfBuffer`).

## Free hosting options (frontend)

### Option 1: GitHub Pages (recommended)

1. Create a GitHub repository and upload these files.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose:
   - **Source**: Deploy from a branch
   - **Branch**: `main` (or your default branch), folder `/root`
4. Save and wait 1–2 minutes.
5. Your site will be live at:
   `https://your-username.github.io/your-repo-name/`

### Option 2: Netlify (drag-and-drop)

1. Go to [https://app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the project folder into the upload area.
3. Netlify instantly gives you a free live URL.
4. (Optional) Create a free account to keep and manage the URL.

### Option 3: Cloudflare Pages

1. Create a free Cloudflare account.
2. In **Pages**, choose **Create a project**.
3. Connect your GitHub repository.
4. Build settings for this static site:
   - Build command: *(leave empty)*
   - Output directory: `/`
5. Deploy.

> Note: the Gumroad webhook server is a backend service and should be hosted on a Node.js host (e.g., Render, Railway, Fly.io, or a VPS), not on static-only hosting.

## Connect a real payment button later

You can replace the placeholder button with:

- Gumroad product link
- Stripe Payment Link
- PayPal checkout link

In `product.html`, change:

```html
<button class="btn btn-primary" id="buyButton" type="button">Buy Now (Placeholder)</button>
```

to something like:

```html
<a class="btn btn-primary" href="https://yourname.gumroad.com/l/your-product" target="_blank" rel="noopener">Buy Now</a>
```
