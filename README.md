# BPCL Gulbarga Load Restriction

Static GitHub Pages dashboard, migrated from the original Python application.

## Deploy
1. Use a public repository. Keep the folder structure intact.
2. Open Settings > Pages > Deploy from a branch > main > /docs > Save.
3. Wait for deployment to succeed. Share the Pages URL. In this repo the expected URL is https://ksandeep18.github.io/sampleLoad/.
4. The original data and approvals are already migrated to docs/dashboard.json.

## Daily owner workflow
1. Download the latest repository ZIP (Code > Download ZIP), extract it, and open editor/index.html locally in Chrome or Edge. Keep docs and editor together.
2. Import docs/dashboard.json from the current main branch (or from the extracted ZIP, if current). The editor is an unpublished draft, so always begin with the latest JSON.
3. Choose today's Excel report and report date, upload, and make HQ approval changes if needed. Download the restriction Excel and history CSV from this editor.
4. Click Download updated dashboard.json. Check that its filename is exactly dashboard.json.
5. Replace docs/dashboard.json on GitHub: open docs, Add file > Upload files, choose the new dashboard.json, and commit to main. Wait for the Pages deployment. Viewers see the data after deployment and can refresh; the site checks every minute.
6. Do not close the editor until you download your updated JSON; draft changes are in memory only.

## Access
Public viewers have no login, uploads, approval editing, or export buttons. Public records and code can still be copied. Only GitHub users with write access can publish changes. Add/revoke trusted collaborators in GitHub Settings > Collaborators. They can edit repository files, not just the dataset. Never embed credentials in JavaScript. The local editor is outside the published docs directory.

## Transfer to your friend's GitHub
Copy the repository (including docs and editor) to their repository. Enable Pages from main /docs. They control collaborators and use the same daily process. Share their generated Pages URL.

## Original rules
A/B/D/V of the active Excel sheet are RO ID, name, sales area, status; first row is headers. Seven latest distinct report dates, replacement of a repeated date, rejection of older uploads outside that window, rejection of duplicate RO IDs. Offline/Partially Online on the latest report qualifies for next-day restriction unless a saved HQ approval covers that next day (inclusive end date; ignored legacy start date). Complete history is unaffected by approvals. The editor exports the original styled restriction XLSX and complete-history CSV. Modern browsers support the bundled ordinary unencrypted XLSX parser; it reads cached values and does not evaluate formulas. Use a browser that supports DecompressionStream. No separate backup feature, no server, no database, and no application login.
