# SSIT Equipment Tracker — manual Excel reports

This branch uses client-side Excel generation in the browser. Users select a reporting period and click **Xuất Excel + phân tích**.

## No scheduled backend required
- No Cloud Functions or Cloud Scheduler.
- No Firebase Blaze upgrade is required for the manual report feature itself.
- No automated files are generated while the app is closed.
- Existing Firebase Firestore remains the data source for movement and incident records.

## Reports
The movement export workbook contains:
- Movement event detail for the selected period.
- Equipment movement frequency ranking.
- Dispatcher movement frequency ranking.

Breakdown/CM is recorded in Firestore from the app's right-click block action. This version displays active incidents; scheduled shift Excel exports are intentionally excluded.

## Important
- Dispatcher attribution uses the display name selected in the app, not verified user authentication.
- The app must be able to read the relevant Firestore history to build complete reports.
- No Firestore or Storage security rules are changed by this branch.
