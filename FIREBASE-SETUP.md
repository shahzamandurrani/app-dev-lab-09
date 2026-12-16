# Firebase Setup — Lab 09

This guide connects your Lab 09 app to **your own** Firebase project, step by step, and
ends with a file of helper functions for reading and writing Firestore. Do it once,
before you write any app code. It takes about 15 minutes.

| Step | What you do | Where |
|---|---|---|
| 1 | Create a Firebase project | browser |
| 2 | Register your Android app and download `google-services.json` | browser |
| 3 | Put the file in the project and add two Gradle lines | your project |
| 4 | Create the Firestore database in test mode | browser |
| 5 | Create the `events` collection and its first documents | browser |
| 6 | Rebuild and check the app can read it | terminal |

Every student makes their own project. Never share `google-services.json` and never
commit it to a public repository: it carries your project's API key.

---

## Step 1 — Create the project

1. Open **console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project**.
3. **Project name:** `booking-` followed by your roll number, e.g. `booking-bscs23001`.
   Firebase adds a short suffix to make the project id unique; leave it.
4. Tick **I accept the Firebase terms** and click **Continue**.
5. **Google Analytics:** turn it **off**. This lab does not use it.
6. Click **Create project**, wait, then **Continue**. You land on the project's
   overview page, on the free **Spark** plan, which is all this lab needs.

   ![Create a project: the name, then accept the terms and Continue.](images/firebase-01-create-project.png){width=55%}


---

## Step 2 — Register your Android app

1. On the overview page, under the project name, click **+ Add app**, then the
   **Android** icon.

   ![The + Add app button is under the project name.](images/firebase-02-add-app.png){width=80%}

2. **Android package name:** the `applicationId` in your starter's
   `android/app/build.gradle`:

   ```gradle
   defaultConfig {
       applicationId "com.lab09rsvp"     // <- type exactly this
   ```

   It must match character for character. If it differs, the build stops with
   *No matching client found for package name*.
3. **App nickname:** leave it empty. Click **Register app**.

   ![Register app: type the package name, leave the nickname empty.](images/firebase-03-package-name.png){width=55%}

4. Click **Download google-services.json**. Then click **Next**.

   ![Download google-services.json. (This screenshot shows a different package name; yours is com.lab09rsvp.)](images/firebase-04-download-config.png){width=70%}

5. **Skip the "Add Firebase SDK" step.** Its snippet is for Kotlin `build.gradle.kts`
   files; a React Native project uses `build.gradle`, and Step 3 below gives you the
   two lines it needs. The React Native Firebase packages bring the SDK themselves.
   Click **Next**, then **Continue to console**.

   ![Skip this step: it is for Kotlin build.gradle.kts files. Step 3 below is the React Native version.](images/firebase-05-skip-sdk-step.png){width=60%}


---

## Step 3 — Connect the project

1. Move the downloaded file into your project:

   ```
   your-repo/
     android/
       app/
         build.gradle
         google-services.json     <- here, beside build.gradle
   ```

2. Open `android/build.gradle` (the **project** one). Inside `buildscript`, inside
   `dependencies`, add the last line shown:

   ```gradle
   buildscript {
       dependencies {
           classpath("com.android.tools.build:gradle")
           classpath("com.facebook.react:react-native-gradle-plugin")
           classpath("org.jetbrains.kotlin:kotlin-gradle-plugin")
           classpath("com.google.gms:google-services:4.6.0")   // <- add
       }
   }
   ```

3. Open `android/app/build.gradle` (the **app** one) and add this as its very last line:

   ```gradle
   apply plugin: "com.google.gms.google-services"
   ```

4. The packages are already in your starter's `package.json`
   (`@react-native-firebase/app` and `@react-native-firebase/firestore`, version
   `27.1.0`), so you only install them:

   ```sh
   npm install
   ```

Do not rebuild yet; the database comes first.

---

## Step 4 — Create the Firestore database

1. In the left menu, open **Databases & Storage**, then **Firestore**.
   Not *Realtime Database*: that is an older, different database, and the lab's code
   cannot read it.

   ![Databases & Storage, then Firestore (not Realtime Database).](images/firebase-06-firestore-menu.png){width=40%}

2. Click **Create database**.
3. **Edition:** Standard (if asked).
4. **Database ID:** leave it as `(default)`. The app connects to the default database.
5. **Location:** the nearest one, e.g. `asia-south1 (Mumbai)`. You cannot change it
   later. Click **Next**.

   ![Keep the database ID (default) and pick the nearest location.](images/firebase-07-database-location.png){width=70%}

6. **Rules:** choose **Start in test mode**, then **Create**.

Test mode writes these rules, which you can see on the **Rules** tab:

![Test-mode rules on the Rules tab: read and write allowed until a date.](images/firebase-09-test-mode-rules.png){width=70%}


```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2026, 12, 13);
    }
  }
}
```

They let **anyone** with your project id read and write until that date, then refuse
everything. That is right for a lab and never right for a real app; Week 10 adds sign-in
and proper rules. If the app ever says *Missing or insufficient permissions*, open the
**Rules** tab, make sure the date is in the future, and click **Publish**. New rules take
about a minute to apply.

---

## Step 5 — Create the `events` collection

Firestore stores **documents** (records with named fields) inside **collections**
(folders). You cannot create an empty collection, so you make it together with its
first document.

1. On the Firestore **Data** tab, click **Start collection**.
2. **Collection ID:** `events`. Click **Next**.

   ![Start a collection: the collection ID is events.](images/firebase-08-start-collection.png){width=60%}

3. **Document ID:** click **Auto-ID**.
4. Add four fields, one row each, with **+ Add field**. Each row has three boxes:
   **Field**, **Type** and **Value**.

   | Field | Type | Example value |
   |---|---|---|
   | `title` | string | `Campus Hackathon` |
   | `venue` | string | `Arfa Tower` |
   | `date` | **timestamp** | pick a day and a time |
   | `totalGuests` | **number** | `0` |

5. Click **Save**. For each further event, click **+ Add document** in the `events`
   column and repeat.

Add **three** events: two in the future and **one in the past**. The past one must not
appear in the app, which is how you check the "upcoming only" query. The app's
**+ Add** form refuses past dates, so the Console is the only place to make it.

Three mistakes that make an event silently vanish from the app:

- **Field names are case-sensitive.** `totalGuests`, not `TotalGuests` or `totalguests`.
- **`date` must be type timestamp**, not a string that looks like a date. A string never
  matches the app's date query.
- **`totalGuests` must be type number**, or the app cannot add guests to it.

You do **not** create the `bookings` subcollection. The app creates
`events/{id}/bookings` itself the first time someone replies to that event.

---

## Step 6 — Rebuild and check

Native files changed (`google-services.json`, the Gradle lines), so a Metro reload is
not enough. Rebuild:

```sh
npm run android
```

With the finished app, your events appear in date order. Leave the app open, change an
event's `totalGuests` in the Console, and watch the phone update within a second.

### When it does not work

| What you see | Why | Fix |
|---|---|---|
| *No matching client found for package name* (build) | the package name in Step 2 differs from `applicationId` | register the right name with **+ Add app**, download the file again |
| *File google-services.json is missing* (build) | the file is not in `android/app/` | move it beside `android/app/build.gradle` |
| *No Firebase App '[DEFAULT]' has been created* (app) | the app was not rebuilt after Step 3, or the Gradle lines are missing | check both lines, then `npm run android` |
| *Cloud Firestore API has not been used in project ...* (log) | the database does not exist yet | do Step 4 |
| *Missing or insufficient permissions* (log) | the rules refuse reads | **Rules** tab: test-mode rules with a future date, **Publish**, wait a minute |
| the list is empty but the Console has events | `date` is a string, a field name is misspelled, or every event is in the past | fix the field in the Console; the app updates by itself |

To read the log while the app runs: `npx react-native log-android`.

---

## Helper functions for Firestore

Your starter already contains **`src/firebaseHelpers.js`**, a small file of general
helpers, listed in full below. Using it is optional: your screens (or your own
`eventsApi.js`) may call these instead of calling Firestore directly. Each
helper takes a **collection path**, so the same function works on `events` and on a
subcollection such as `events/abc123/bookings`.

```js
// src/firebaseHelpers.js: general Firestore helpers (modular API).
import {
  getFirestore, collection, doc, query, onSnapshot,
  getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  writeBatch, increment, serverTimestamp, Timestamp,
} from '@react-native-firebase/firestore';

// Re-exported so other files can build filters and values without
// importing Firestore themselves.
export { where, orderBy } from '@react-native-firebase/firestore';
export { increment, serverTimestamp, Timestamp };

const db = () => getFirestore();

// One document snapshot -> a plain object with its id.
const withId = d => ({ id: d.id, ...d.data() });

// ---- GET: read once ----------------------------------------------------------

// Every document in a collection (optionally filtered / ordered), read once.
export async function getAllData(path, ...constraints) {
  const snapshot = await getDocs(query(collection(db(), path), ...constraints));
  return snapshot.docs.map(withId);
}

// One document by id, or null if it does not exist.
export async function getOneData(path, id) {
  const snapshot = await getDoc(doc(db(), path, id));
  return snapshot.exists() ? withId(snapshot) : null;
}

// ---- GET: live ---------------------------------------------------------------

// Call onChange with the whole list now and after every change.
// Returns the unsubscribe function: call it when the screen unmounts.
export function listenToData(path, onChange, onError, ...constraints) {
  return onSnapshot(
    query(collection(db(), path), ...constraints),
    snapshot => onChange(snapshot.docs.map(withId)),
    onError,
  );
}

// ---- ADD / CHANGE / DELETE ---------------------------------------------------

// Add a new document with an Auto-ID. Resolves to the new id.
export async function addData(path, data) {
  const ref = await addDoc(collection(db(), path), data);
  return ref.id;
}

// Change some fields of one document; other fields are left alone.
export function updateData(path, id, fields) {
  return updateDoc(doc(db(), path, id), fields);
}

// Delete one document. (Its subcollections are NOT deleted with it.)
export function deleteData(path, id) {
  return deleteDoc(doc(db(), path, id));
}

// ---- SEVERAL WRITES THAT MUST LAND TOGETHER ----------------------------------

// writes: [{ type: 'add', path, data } | { type: 'update', path, id, fields }]
// All of them are saved, or none are.
export function saveTogether(writes) {
  const batch = writeBatch(db());
  for (const w of writes) {
    if (w.type === 'add') {
      batch.set(doc(collection(db(), w.path)), w.data);
    } else {
      batch.update(doc(db(), w.path, w.id), w.fields);
    }
  }
  return batch.commit();
}
```

### Using them

The examples use a **notes** app, not the lab's events: read the pattern, then write the
lab's own calls in your screens or in `eventsApi.js`.

```js
import {
  addData, getAllData, listenToData, updateData, saveTogether,
  where, orderBy, increment, serverTimestamp, Timestamp,
} from './firebaseHelpers';

// ADD: a new note; a Date is stored as a Timestamp.
const id = await addData('notes', {
  text: 'Buy chai',
  due: Timestamp.fromDate(new Date(2026, 11, 1, 9, 0)),
  likes: 0,
});

// GET once: notes due from now on, soonest first.
const upcoming = await getAllData(
  'notes',
  where('due', '>=', Timestamp.now()),
  orderBy('due'),
);
// Each item is { id, text, due, likes }. `due` is a Timestamp: call
// due.toDate() to get a JavaScript Date before formatting it.

// GET live, from a screen (subscribe once, unsubscribe on unmount):
useEffect(() => {
  const stop = listenToData('notes', setNotes, () => setFailed(true), orderBy('due'));
  return stop;
}, []);

// SUBCOLLECTION: a comment on one note, in notes/{id}/comments.
await addData(`notes/${id}/comments`, { by: 'Zara', at: serverTimestamp() });

// CHANGE: add 1 to a counter on the server (never likes + 1 from the phone).
await updateData('notes', id, { likes: increment(1) });

// TOGETHER: a comment and its counter, both or neither.
await saveTogether([
  { type: 'add', path: `notes/${id}/comments`, data: { by: 'Omar', at: serverTimestamp() } },
  { type: 'update', path: 'notes', id, fields: { commentCount: increment(1) } },
]);
```

| Helper | Returns | Firestore call underneath |
|---|---|---|
| `getAllData(path, ...filters)` | a promise of `[{ id, ...fields }]` | `getDocs(query(...))` |
| `getOneData(path, id)` | a promise of `{ id, ...fields }` or `null` | `getDoc` |
| `listenToData(path, onChange, onError, ...filters)` | the **unsubscribe** function | `onSnapshot` |
| `addData(path, data)` | a promise of the new id | `addDoc` |
| `updateData(path, id, fields)` | a promise | `updateDoc` |
| `deleteData(path, id)` | a promise | `deleteDoc` |
| `saveTogether(writes)` | a promise | `writeBatch` ... `commit` |

A **read once** (`getAllData`) does not update when the data changes. Lab 09's list must
stay live, so it needs `listenToData` (or `onSnapshot`) for the events.
