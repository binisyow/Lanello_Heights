# Lanello Heights — local + Vercel

All 49 images are local. Keep the original Apps Script project separate. This frontend uses `/api/inquiry` and the existing Apps Script `doPost` endpoint, with Google Sheets as the database.

## Configure Apps Script (existing project)
- Use the latest CRO backend, which permits optional email/address and stores Inquiry type in column I. A reference copy is supplied separately; don't upload it to Vercel. Run setupSheet and authorize. Check that column I is free before setup. Keep the original Apps Script HTML and Drive assets unchanged.
- Project Settings > Script properties: create INQUIRY_SECRET with a random secret (or reuse the existing secret). Generate locally using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Do not share it or commit it.
- Deploy > Manage deployments > edit > New version > Execute as Me > Who has access Anyone. Copy the web app URL ending in /exec (not /dev, Script ID, or Drive file ID). Organization policies may disallow anonymous access.

## Test on your computer (Node.js 22)
- Extract the ZIP and open the folder containing package.json in VS Code.
- PowerShell: `Copy-Item .env.example .env.local` then edit .env.local with the /exec URL and the same secret.
- Run `npm run dev` and open http://127.0.0.1:3000. Use this server rather than Live Server. No npm dependencies required.
- Send one clearly marked test inquiry from the popup. Verify a new row in Lanello Leads. This is a real write; remove test data afterward. Don't test with actual customer information. If submission fails, check Apps Script deployment permissions, secret, execution history and spreadsheet schema. If response times out, check sheet before retrying.
- `npm test` checks the proxy with mocked upstream responses; it does not write to Google Sheets.

## GitHub / Vercel
- Use a company-approved private repository. Keep .env.local and credentials out of Git. All image files must remain in the project. Only publish approved images.
- Import repository in Vercel, root directory containing package.json, framework Other, Node.js 22, build command npm run build, output directory dist (provided in vercel.json).
- Add APPS_SCRIPT_URL and INQUIRY_SECRET in Vercel project Settings > Environment Variables, Production (and Preview only if intended). Redeploy after changes. No secret in browser code.
- Submit a test inquiry on the Vercel URL and check Google Sheets before public launch. Public forms can receive spam: add production rate limiting or CAPTCHA if needed. The included origin check and honeypot are basic protections, not comprehensive bot prevention. Keep the spreadsheet private.
- Vercel Hobby is for personal non-commercial use; choose an appropriate company plan for this site.
