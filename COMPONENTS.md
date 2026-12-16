# Components — Lab 09

Weeks 7 and 8 built the backend by hand. This week you rent one: **Firebase Firestore**, a
database in Google's cloud that the phone reads and writes directly, with no server of
yours in between, and that **pushes** every change to the phone the moment it happens.

| New this lab | What it is |
|---|---|
| a Firebase project | your own cloud backend; set up with `FIREBASE-SETUP.pdf` |
| collections, documents, subcollections | how Firestore stores data: folders of JSON-like records |
| `Timestamp` | Firestore's date type, and `.toDate()` to get a JavaScript `Date` |
| `getFirestore`, `collection`, `doc` | getting hold of the database, a folder, one record |
| `query`, `where`, `orderBy` | asking for some documents, in an order |
| `onSnapshot` and its unsubscribe | a **live** read: your callback runs again on every change |
| `addDoc`, `Timestamp.fromDate` | one new document with an Auto-ID; a JavaScript `Date` stored as a timestamp |
| `writeBatch`, `increment`, `serverTimestamp` | several writes that land together; adding on the server; the server's clock |
| `disabled` on a button | a button that ignores presses while something is in flight |
| `??`, and a regular expression test | a fallback for a missing value; "is this only digits?" |
| `new Date(y, m - 1, d, h, min)` | building a date from what the user typed, and catching `30 Feb` |

Carried forward, already defined: `View`, `Text`, `TextInput` and the `Field` wrapper
(Lab 01), `useState`, `useEffect` and its cleanup (Labs 02 and 04), `FlatList` with
`keyExtractor` (Labs 02–03), the stack navigator and `route.params` (Labs 02–04),
`ActivityIndicator` and `async`/`await` with `try`/`catch` (Lab 04), `SafeAreaView`
(Lab 05), `Touchable`, `TouchButton` and `StatusBar` (Lab 07), `padStart` (Lab 02),
`.trim()` and `Number()` (Lab 04).

**Every example below is deliberately not the lab's own app.** A book club, not an event
list. Read the pattern here, then write the lab's version yourself.

---

## Firebase, and where its setup lives *(new in this lab)*

A **Firebase project** is a bundle of Google cloud services that belongs to you; this lab
uses one of them, **Cloud Firestore**, as the app's data store. Creating the project,
connecting the app (`google-services.json`), creating the database and adding the first
events are all in **`FIREBASE-SETUP.pdf`**, beside this file, along with a set of helper
functions. Do that first; this page explains the code.

React Native Firebase is two packages, both already in your `package.json`:

| Package | What it gives you |
|---|---|
| `@react-native-firebase/app` | the connection to your project; you never import it in this lab |
| `@react-native-firebase/firestore` | the database functions below |

---

## How Firestore stores data *(new in this lab)*

There are no tables and no SQL. There are **collections** of **documents**.

- A **document** is one record: a set of named fields, like a JavaScript object. Each has
  an **id**, which the Console can make up for you (**Auto-ID**).
- A **collection** is a named folder of documents: `clubs`.
- A document can hold its own collections, called **subcollections**. The members of one
  club live under that club: `clubs/{clubId}/members`. The path alternates
  collection, document, collection, document.

```
clubs                         <- collection
  Xr8fP2...                   <- document (an Auto-ID)
    name: "Urdu Novels"         string
    meets: <timestamp>          timestamp
    memberCount: 4              number
    members                   <- subcollection of this one club
      a91Kd...                <- document
        name: "Zara"
```

A field has a **type**. When you add a field in the Console, pick the type from the
dropdown: a date must be a **timestamp**, not a string that looks like one, or `where` and
`orderBy` on it will not work.

### `Timestamp`

Firestore's own date type. A field stored as a timestamp comes back as a `Timestamp`
object, not a JavaScript `Date`:

| Call | Gives |
|---|---|
| `Timestamp.now()` | this moment, as a `Timestamp` (use it in a query) |
| `Timestamp.fromDate(d)` | a `Date` turned into a `Timestamp` |
| `stamp.toDate()` | a `Timestamp` turned into a JavaScript `Date` (use it before formatting) |

---

## Reading: `getFirestore`, `collection`, `query`, `onSnapshot` *(new in this lab)*

Everything is imported from one package, by name:

```js
import {
  getFirestore, collection, doc, query, where, orderBy, onSnapshot,
  writeBatch, increment, serverTimestamp, Timestamp,
} from '@react-native-firebase/firestore';
```

| Function | What it returns |
|---|---|
| `getFirestore()` | the database, `db` |
| `collection(db, 'clubs')` | a reference to the `clubs` collection |
| `collection(db, 'clubs', clubId, 'members')` | a reference to one club's subcollection |
| `doc(db, 'clubs', clubId)` | a reference to one document |
| `doc(collection(...))` | a reference to a **new** document with a fresh Auto-ID |
| `where(field, op, value)` | a filter; `op` is `'=='`, `'<'`, `'<='`, `'>'`, `'>='` or `'!='` |
| `orderBy(field)` | an order, smallest first; `orderBy(field, 'desc')` for largest first |
| `query(ref, ...filters)` | the collection, narrowed by the filters and orders you pass |

A reference is only an *address*. Nothing is read until you ask.

### `onSnapshot`: a read that stays open

`getDocs` would read once. **`onSnapshot`** reads now *and* every time the result changes,
calling your function each time with a fresh **snapshot**. Change a document in the
Console and the phone's callback runs within a second.

| Part | What it is |
|---|---|
| `onSnapshot(ref, onNext, onError)` | start listening; **returns the unsubscribe function** |
| `snapshot.docs` | an array of documents, in the query's order |
| `d.id` | that document's id |
| `d.data()` | its fields, as a plain object |

```js
// Clubs that have not met yet, soonest first.
export function watchClubs(onClubs, onError) {
  const db = getFirestore();
  const upcoming = query(
    collection(db, 'clubs'),
    where('meets', '>=', Timestamp.now()),
    orderBy('meets'),
  );
  return onSnapshot(
    upcoming,
    snapshot => onClubs(snapshot.docs.map(d => ({
      id: d.id,
      name: d.data().name,
      meets: d.data().meets.toDate(),
      memberCount: d.data().memberCount ?? 0,
    }))),
    onError,
  );
}
```

`where` and `orderBy` on the **same** field need nothing else. Filtering on one field and
ordering by another asks for a *composite index*; the error message carries a link that
creates it. This lab never needs one.

### Listening from a screen: subscribe in `useEffect`, unsubscribe in its cleanup

A listener keeps running after the screen is gone unless you stop it, and every extra
subscription costs a read on every change. So: subscribe **once**, in a `useEffect` with
an empty dependency array, and **return the unsubscribe function** as the effect's
cleanup. React calls it when the screen unmounts.

```js
const [clubs, setClubs] = useState(null);   // null = nothing has arrived yet

useEffect(() => {
  const stop = watchClubs(setClubs, () => setFailed(true));
  return stop;                               // React calls this on unmount
}, []);
```

Starting at `null` rather than `[]` is what lets a screen tell *still loading* apart from
*loaded, and empty*.

---

## Writing: `writeBatch`, `increment`, `serverTimestamp` *(new in this lab)*

| Call | What it does |
|---|---|
| `writeBatch(db)` | a batch: writes you queue now and send together |
| `batch.set(docRef, data)` | queue "create this document with these fields" |
| `batch.update(docRef, fields)` | queue "change these fields of an existing document" |
| `batch.commit()` | send them all; a promise. **All land, or none do.** |
| `increment(n)` | used as a field value: "add `n` to whatever the server has" |
| `serverTimestamp()` | used as a field value: "the server's clock, when this lands" |

`addDoc(collectionRef, data)` and `updateDoc(docRef, fields)` do one write each, if you
prefer them; but two separate writes can half-happen, and a batch cannot.

```js
// One new member, and the club's count goes up by one, together.
export function joinClub(clubId, name) {
  const db = getFirestore();
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'clubs', clubId, 'members')), {
    name,
    joinedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'clubs', clubId), { memberCount: increment(1) });
  return batch.commit();
}
```

### Why `increment`, and never `count + 1`

The phone's copy of a number can be a second old. If two people join at once and both
phones write `memberCount: 4 + 1`, the server ends at 5 and one member has vanished.
`increment(1)` sends the *instruction*, not the answer, and the server applies both: 6.
Any counter that more than one phone can change is written this way.

---

## Adding one document: `addDoc` *(new in this lab)*

`addDoc(collectionRef, data)` creates **one** new document with a fresh Auto-ID and
resolves when it is saved. It is the right call when nothing else has to change at the
same time; when two writes belong together, use a batch (above).

A date the user typed is a JavaScript `Date` in the app. Store it with
**`Timestamp.fromDate(date)`**, never as a string: `where` and `orderBy` compare
timestamps, and a string like `"2026-11-28"` would sort as text and match nothing.

```js
// A new club, with no members yet.
export function createClub(name, meets) {
  const db = getFirestore();
  return addDoc(collection(db, 'clubs'), {
    name,
    meets: Timestamp.fromDate(meets),
    memberCount: 0,
  });
}
```

Because the list screen is listening with `onSnapshot`, it shows the new club the moment
`addDoc` lands; the form only has to go back.

---

## A button that waits: `disabled` *(new in this lab)*

While a write is in flight, a second press would send it twice. `TouchableOpacity`, and
so `TouchButton`, takes `disabled`: when it is `true`, presses are ignored. Drive it from
state, and change the label so the user can see why.

```js
const [saving, setSaving] = useState(false);

async function onJoin() {
  setSaving(true);
  try {
    await joinClub(clubId, name.trim());
    navigation.goBack();
  } catch (e) {
    setMessage('That did not save. Try again.');
    setSaving(false);
  }
}

<TouchButton
  label={saving ? 'Joining…' : 'Join'}
  onPress={onJoin}
  disabled={saving}
  style={[styles.join, saving && styles.joinBusy]}
/>
```

`saving && styles.joinBusy` is `false` when not saving, and a style array skips `false`.

---

## JavaScript this lab leans on

**`??`, the nullish fallback.** `a ?? b` is `a`, unless `a` is `null` or `undefined`, then
`b`. `d.data().memberCount ?? 0` survives a document someone added without that field.
Unlike `||`, it keeps a real `0`.

**Testing a string against a pattern.** `/^\d+$/.test(text)` is `true` only if `text` is
one or more digits and nothing else: `^` is the start, `\d+` one or more digits, `$` the
end. So `'12'` passes, while `''`, `'2.5'`, `'-1'` and `'3 '` do not. `Number('2.5')` alone
would happily give `2.5`, which is why the pattern comes first.

```js
const ok = /^\d+$/.test(seats) && Number(seats) >= 1 && Number(seats) <= 6;
```

**Building a `Date` from typed text.** `new Date(year, monthIndex, day, hours, minutes)`
makes a date in the phone's local time. Two traps:

- the month is **counted from 0**: January is `0`, so pass `month - 1`;
- it never refuses: `new Date(2026, 1, 30)` (30 February) quietly becomes **2 March**.

So pull the numbers out with a pattern, build the date, and check it reads back the same:

```js
const m = /^(\d{2})\/(\d{2})$/.exec(text);      // "14/03" as day/month
if (m) {
  const day = Number(m[1]);
  const month = Number(m[2]);
  const d = new Date(2027, month - 1, day);
  const real = d.getDate() === day && d.getMonth() === month - 1;
}
```

`regex.exec(text)` returns `null` on no match, or an array whose `[1]`, `[2]`, … are the
parts in brackets. `d.getTime() <= Date.now()` asks "is this in the past?".

**Template literals in paths and ids.** `` `club-row-${club.id}` `` builds a different
`testID` for every row, the same way the lab's rows are named.

---

## How the grader sees Firestore

The tests never touch your real project. They replace `@react-native-firebase/firestore`
with a small fake database that understands the functions in the tables above, fill it
with events of their own, and then play the Firebase Console: they add, change and delete
events while your screen is open, and check what it shows. They also read back every
write you make. Two consequences:

- Use the **modular** functions listed here. The older `firestore().collection(...)` style
  is not understood by the fake.
- Your screens must work with *their* events, not only the ones you typed into your
  Console. Never hard-code an id or a title.
