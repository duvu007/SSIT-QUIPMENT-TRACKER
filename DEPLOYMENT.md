# SSIT Equipment Tracker — manual Excel reports

This branch generates Excel files in the user's browser. Select a reporting period and click the relevant export button.

## No scheduled backend required
- No Cloud Functions or Cloud Scheduler are included.
- Firebase Blaze is not required solely for these manual, browser-generated exports.
- No report is generated automatically while the app/browser is closed.
- Firestore remains the source of movement and Breakdown/CM records.

## Reports
The movement workbook contains:
- Movement event details for the selected period.
- RTG movement-frequency ranking (TP/SP movements are excluded from this ranking).
- Dispatcher movement-frequency ranking.

The Breakdown/CM workbook contains:
- Equipment, block, event type and incident/work name.
- Start/end timestamps and the display names of the people recording/closing the event.
- Open incidents are shown with no end time.

## Operational notes
- Breakdown/CM records are stored in the Firestore `incidents` collection. The active Firestore security rules must allow the app to read and write this collection; this repository does not contain or change the project's deployed Firestore rules. Test this before operational use.
- Reports can only include records the browser successfully reads from Firestore. The app currently loads the full movement and incident history, so Firestore read volume and browser loading time may increase as history grows.
- Dispatcher attribution uses the selected display name, not verified user authentication.
- Equipment retirement is a soft-delete (`active:false`); historical records are retained.
