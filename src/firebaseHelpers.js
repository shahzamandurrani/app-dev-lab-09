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
