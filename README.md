# Octane Links — existing website update
This is the source exported from the existing Octane Links Hostinger AI Builder project, with the approved website updates applied. The original hosting configuration and database are deliberately not included. The original live site is not replaced by creating this repository.

## Local verification
Use Node.js 24 and npm:
```sh
npm ci
npm run build
npm start
```
The main app serves on port 3000 unless PORT is supplied.

## Deployment
Hostinger AI Builder cannot re-import Git source. Deploy as a Node.js web app to a temporary/staging URL first. Build from the repository root with `npm run build` and start with `npm start`. Set Node.js 24, and only switch octanelinks.com after reviewing the staging deployment and retaining the original AI Builder project, DNS, email service and database backups. Do not delete the current site or change its DNS/MX records as part of a Git push.

## Contact and meeting forms
Both POST to /api/enquiry. SMTP settings (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM) and an owner-confirmed comma-separated ENQUIRY_RECIPIENTS value must be configured as private server environment variables. Intended recipients are Bilal@octanelinks.com and Adil@octanelinks.com; confirm both first. No credential is in this repository. The forms report success only when the SMTP server accepts a message. Verify receipt in both inboxes with test submissions on staging before switching the domain. The included legacy PocketBase backend source is retained for compatibility, but production database contents and its secrets are excluded; current forms send to the confirmed business inboxes directly.

## Approval items
The exported backup had no Portfolio or Achievements routes and used a generic O favicon/wordmark. The two requested navigation routes are neutral noindex pages pending approval; no projects, certificates, or claims were invented. Restore any separate original page content before migrating if it exists. The red/silver logo and mountain scene are extracted from the supplied homepage design reference, rather than independently supplied high-resolution artwork. Six exact supplied team portraits are included. Telegram handles are visible; enable links only upon confirmation.

## Verification performed
Production build and TypeScript passed. All seven navigation pages and the retained partnerships route returned HTTP 200 locally. Desktop (1440px) and mobile (390px) browser checks passed with no page errors or horizontal overflow. Both forms submitted successfully to a local test SMTP server using fictitious addresses; real inbox delivery and live deployment remain unverified.
