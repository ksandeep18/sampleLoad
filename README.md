# BPCL Gulbarga Load Restriction

Public read-only dashboard on GitHub Pages; local Python editor retains the original Excel processing and export logic.

## One-time setup (owner / collaborator)
1. Install Python 3 and GitHub Desktop. Sign into GitHub Desktop with a GitHub account that can write to the repo.
2. Clone this repository using GitHub Desktop (File > Clone repository). Keep docs and editor together.
3. Open the cloned folder, then editor/start-editor.bat (Windows). It installs openpyxl if missing and opens the browser editor. Alternatively run `python -m pip install -r editor/requirements.txt` once, then `python editor/server.py`. Open http://127.0.0.1:8000/ if the browser does not open automatically.
4. GitHub Pages: Settings > Pages > Deploy from a branch > main > /docs. Share the Pages URL: https://ksandeep18.github.io/sampleLoad/.

## Daily update
1. In GitHub Desktop, select the repo and Fetch origin / Pull origin. Make sure you start from the latest clean main branch and coordinate with other editors.
2. Double-click editor/start-editor.bat.
3. Select the report date and Excel and click Upload & Update Dashboard. Python automatically updates the local docs/dashboard.json and the editor dashboard. No JSON import or download is needed.
4. Manage HQ approvals and export restriction XLSX or full history CSV if required. All data and approval changes are saved immediately to the same local JSON.
5. In GitHub Desktop, review the changed docs/dashboard.json. Enter a summary such as Daily connectivity update, Commit to main, then Push origin. Do not commit the original Excel file. If another editor already pushed changes, pull and reconcile before publishing.
6. Wait for GitHub Pages deployment. All viewers see the latest published results; the site refreshes every minute. Close the local Python window when done. The public website stays online.

## Access
Public viewers have no login, editing or export controls. Public data can still be copied. Only GitHub collaborators with write access can publish updates. Add or remove them through repository Settings > Collaborators. The Python editor listens on localhost only; it is not hosted on Pages. No external database, credentials in source code, or automatic push.

## Original logic
Excel active sheet columns A, B, D, V (RO ID, name, sales area, status). Latest seven distinct report dates, same-date replacement, old-date and duplicate-ID validation. Latest Offline or Partially Online outlets are restricted for the next day, except valid HQ approvals with inclusive end dates. History ignores approvals. Original styled XLSX and CSV exports remain. A single docs/dashboard.json holds connectivity data and approvals; Git history retains committed versions.

## Handover
Copy or clone this repository to your friend's own account, enable Pages on main /docs, and invite trusted editors. They use GitHub Desktop and the local Python editor with the same workflow.
