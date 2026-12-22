# SSIT Equipment Tracker — scheduled reports

This branch contains the UI/reporting work and Firebase scheduled functions.

## Scheduled exports (Asia/Ho_Chi_Minh)
- Breakdown/CM shift report: every day at 06:30 and 18:30. The function captures incidents started or ended in the preceding 12-hour shift, plus incidents still open at the cutoff.
- Movement report: weekly (Monday 06:00), monthly (day 1 at 06:00), yearly (January 1 at 06:00).
- Files are written under the Firebase Storage `reports/` folder. Metadata is written to Firestore collection `reportFiles`.

## Deploy
Requirements: Node.js 20, Firebase CLI, access to the Firebase project, and the Blaze plan (scheduled functions use Cloud Scheduler and require billing).
1. Run `npm install -g firebase-tools`
2. Run `firebase login`
3. From the repository root run `firebase use --add` and select `ssit-equipment-tracker`
4. Run `cd functions && npm install && cd ..`
5. Run `firebase deploy --only functions`

Do not deploy Firestore or Storage rules from this branch. Existing rules are intentionally left untouched. Check the project's current Firestore and Storage rules before using this build in production.

## Notes
- The web UI exports movement reports on demand to Excel.
- Dispatcher rankings use the name selected in the app; the current app does not authenticate dispatcher identity.
- The UI's equipment retirement action is a soft delete: it hides equipment from the active yard view and retains its historical records.
