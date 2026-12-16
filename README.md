# Lab 09 — Event Booking (starter)

A React Native CLI project that already runs. It opens a placeholder screen with a button
that opens a placeholder form, so you can see the navigator working before Firebase is
set up.

```sh
npm install
npm run android        # runs as-is, before Task 1
npm test               # the shared suite in __tests__/
```

Then connect **your own** Firebase project with `FIREBASE-SETUP.md` (or `.pdf`): the
project, `google-services.json`, two Gradle lines, the database and the first events,
plus optional helper functions for Firestore. Read `COMPONENTS.md` (or `.pdf`) before
writing any Firestore code.

| File | Yours to write |
|---|---|
| `src/App.js` | done for you: the native stack, `Events`, `Booking`, `AddEvent` |
| `src/theme.js` | `COLORS` and `SIZES` from the styling contract |
| `src/format.js` | `formatEventDate`, `guestLabel`, `parseEventDate` |
| `src/eventsApi.js` | **optional**: a place for your Firestore code. You may write it in the screens instead, or delete this file |
| `src/screens/EventListScreen.js` | the live list (replace the example) |
| `src/screens/BookingScreen.js` | the booking form |
| `src/screens/AddEventScreen.js` | the new-event form (the + Add button) |
| `src/components/EventRow.js` | one row, no state |
| `src/firebaseHelpers.js` | done for you: optional add / get / listen helpers (see `FIREBASE-SETUP`) |
| `src/components/` | `Box`, `Label`, `Field`, `TouchButton`, `Touchable` from earlier labs |

Keep `google-services.json` out of any public repository.
