// Lab 09 - Event Booking - shared suite (ships to students).
// ---------------------------------------------------------------------------
// How this suite works
//
// * There is no real Firebase here. '@react-native-firebase/firestore' is
//   replaced by a small in-memory Firestore (below) that understands the
//   modular API the handout lists: getFirestore, collection, doc, query, where,
//   orderBy, onSnapshot, getDocs, getDoc, addDoc, setDoc, updateDoc, deleteDoc,
//   writeBatch, increment, serverTimestamp and Timestamp. Use those, from that
//   package, and the grader can see every read and write you make.
// * Your files are found by NAME anywhere under src/, so tidy folders freely,
//   but do not rename a file.
// * Screens are rendered on their own with a fake `navigation` and `route`;
//   App.js is read, not run.
// ---------------------------------------------------------------------------
import path from 'path';
import fs from 'fs';
import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react-native';

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default ||
  require('react-native-safe-area-context/jest/mock'));

jest.mock('@react-native-firebase/app', () => ({ __esModule: true, default: () => ({}), getApp: () => ({}) }), { virtual: true });

jest.mock('@react-native-firebase/firestore', () => {
  class Timestamp {
    constructor(ms) { this._ms = ms; }
    static now() { return new Timestamp(Date.now()); }
    static fromDate(d) { return new Timestamp(d.getTime()); }
    static fromMillis(ms) { return new Timestamp(ms); }
    toDate() { return new Date(this._ms); }
    toMillis() { return this._ms; }
    valueOf() { return this._ms; }
  }
  const store = {
    docs: new Map(),          // path -> fields
    listeners: new Set(),
    onSnapshotCalls: 0,
    unsubscribed: 0,
    holdFirstSnapshot: false, // true: listeners get nothing until release()
    listenError: null,        // an Error: listeners get it instead of data
    failWrites: false,
    writeGate: null,          // a Promise every write waits for
    writes: [],               // every committed write, in order
    nextId: 1,
  };
  const db = { __fakeFirestore: true };
  const parentOf = p => p.split('/').slice(0, -1).join('/');
  const idOf = p => p.split('/').pop();
  const segs = (base, rest) =>
    [base && base.path, ...rest].filter(Boolean).join('/');

  function collection(parent, ...rest) {
    const p = segs(parent && parent !== db ? parent : null, rest);
    return { type: 'collection', path: p, id: idOf(p) };
  }
  function doc(parent, ...rest) {
    let p;
    if (parent && parent.type === 'collection' && rest.length === 0) {
      p = `${parent.path}/auto${store.nextId++}`;
    } else {
      p = segs(parent && parent !== db ? parent : null, rest);
    }
    return { type: 'doc', path: p, id: idOf(p) };
  }
  const where = (field, op, value) => ({ kind: 'where', field, op, value });
  const orderBy = (field, dir = 'asc') => ({ kind: 'orderBy', field, dir });
  function query(ref, ...constraints) {
    return { type: 'query', path: ref.path, constraints: [...(ref.constraints || []), ...constraints] };
  }
  const val = v => (v instanceof Timestamp ? v.toMillis() : v);
  const OPS = {
    '==': (a, b) => a === b, '!=': (a, b) => a !== b,
    '<': (a, b) => a < b, '<=': (a, b) => a <= b,
    '>': (a, b) => a > b, '>=': (a, b) => a >= b,
  };
  function snapDoc(p) {
    const fields = store.docs.get(p);
    return {
      id: idOf(p), ref: { type: 'doc', path: p, id: idOf(p) },
      exists: () => fields !== undefined,
      data: () => (fields ? { ...fields } : undefined),
      get: f => (fields ? fields[f] : undefined),
    };
  }
  function run(ref) {
    if (ref.type === 'doc') return snapDoc(ref.path);
    let paths = [...store.docs.keys()].filter(p => parentOf(p) === ref.path);
    for (const c of ref.constraints || []) {
      if (c.kind === 'where') {
        paths = paths.filter(p => {
          const f = store.docs.get(p)[c.field];
          return f !== undefined && OPS[c.op](val(f), val(c.value));
        });
      }
    }
    for (const c of [...(ref.constraints || [])].reverse()) {
      if (c.kind === 'orderBy') {
        const s = c.dir === 'desc' ? -1 : 1;
        paths.sort((a, b) => s * (val(store.docs.get(a)[c.field]) - val(store.docs.get(b)[c.field])));
      }
    }
    const docs = paths.map(snapDoc);
    return { docs, size: docs.length, empty: docs.length === 0, forEach: fn => docs.forEach(fn) };
  }
  function deliver(l) {
    if (l.dead) return;
    if (store.listenError) { if (l.onError) l.onError(store.listenError); return; }
    l.onNext(run(l.ref));
  }
  function notify() {
    for (const l of store.listeners) if (l.started) deliver(l);
  }
  function onSnapshot(ref, a, b) {
    store.onSnapshotCalls += 1;
    const onNext = typeof a === 'function' ? a : a.next;
    const onError = typeof a === 'function' ? b : a.error;
    const l = { ref, onNext, onError, started: false, dead: false };
    store.listeners.add(l);
    const start = () => { l.started = true; deliver(l); };
    if (store.holdFirstSnapshot) l.start = start; else Promise.resolve().then(start);
    return () => {
      if (!l.dead) store.unsubscribed += 1;
      l.dead = true;
      store.listeners.delete(l);
    };
  }
  const INC = '__increment__';
  const SERVER_TS = '__serverTimestamp__';
  const increment = n => ({ [INC]: n });
  const serverTimestamp = () => ({ [SERVER_TS]: true });
  function resolve(current, data) {
    const out = { ...(current || {}) };
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === 'object' && INC in v) out[k] = (out[k] || 0) + v[INC];
      else if (v && typeof v === 'object' && v[SERVER_TS]) out[k] = Timestamp.now();
      else out[k] = v;
    }
    return out;
  }
  function apply(op) {
    if (op.kind === 'update' && !store.docs.has(op.path)) {
      throw new Error(`No document to update: ${op.path}`);
    }
    const current = op.kind === 'set' && !op.merge ? null : store.docs.get(op.path);
    store.docs.set(op.path, resolve(current, op.data));
    store.writes.push({ kind: op.kind, path: op.path, data: op.data });
  }
  async function commit(ops) {
    if (store.writeGate) await store.writeGate;
    if (store.failWrites) throw new Error('fake: the write was refused');
    ops.forEach(apply);
    notify();
  }
  const addDoc = async (coll, data) => {
    const ref = doc(coll);
    await commit([{ kind: 'set', path: ref.path, data }]);
    return ref;
  };
  const setDoc = (ref, data, opts) => commit([{ kind: 'set', path: ref.path, data, merge: !!(opts && opts.merge) }]);
  const updateDoc = (ref, data) => commit([{ kind: 'update', path: ref.path, data }]);
  const deleteDoc = async ref => {
    if (store.writeGate) await store.writeGate;
    if (store.failWrites) throw new Error('fake: the write was refused');
    store.docs.delete(ref.path); store.writes.push({ kind: 'delete', path: ref.path }); notify();
  };
  const getDocs = async ref => run(ref);
  const getDoc = async ref => snapDoc(ref.path);
  function writeBatch() {
    const ops = [];
    const b = {
      set: (ref, data, opts) => { ops.push({ kind: 'set', path: ref.path, data, merge: !!(opts && opts.merge) }); return b; },
      update: (ref, data) => { ops.push({ kind: 'update', path: ref.path, data }); return b; },
      commit: () => commit(ops),
    };
    return b;
  }

  // ----- what the tests drive ------------------------------------------------
  store.reset = () => {
    store.docs.clear(); store.listeners.clear(); store.writes = [];
    store.onSnapshotCalls = 0; store.unsubscribed = 0; store.nextId = 1;
    store.holdFirstSnapshot = false; store.listenError = null;
    store.failWrites = false; store.writeGate = null;
  };
  // The Firebase Console: add or change an event and tell every listener.
  store.consoleSet = (id, fields) => {
    store.docs.set(`events/${id}`, { ...fields });
    notify();
  };
  store.consoleDelete = id => { store.docs.delete(`events/${id}`); notify(); };
  store.release = () => { for (const l of store.listeners) if (l.start) { l.start(); l.start = null; } };
  store.failListening = err => { store.listenError = err; for (const l of store.listeners) if (l.started) deliver(l); };
  store.bookingsOf = id => [...store.docs.entries()]
    .filter(([p]) => parentOf(p) === `events/${id}/bookings`)
    .map(([p, f]) => ({ id: idOf(p), ...f }));
  store.event = id => store.docs.get(`events/${id}`);
  store.Timestamp = Timestamp;

  return {
    __esModule: true, __store: store,
    getFirestore: () => db, collection, doc, query, where, orderBy, onSnapshot,
    getDocs, getDoc, addDoc, setDoc, updateDoc, deleteDoc, writeBatch, increment,
    serverTimestamp, Timestamp,
    default: () => { throw new Error('Use the modular API (getFirestore, collection, ...), not firestore().collection(...).'); },
  };
}, { virtual: true });

const store = () => require('@react-native-firebase/firestore').__store;

// ----- finding your files by name ------------------------------------------
const SRC = path.join(__dirname, '..', 'src');
function findFile(name) {
  const hits = [];
  (function walk(dir, depth) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, depth + 1);
      else if (e.name === `${name}.js` || e.name === `${name}.jsx`) hits.push({ full, depth });
    }
  })(SRC, 0);
  hits.sort((a, b) => a.depth - b.depth);
  return hits.length ? hits[0].full : null;
}
function moduleNamed(name) {
  const file = findFile(name);
  if (!file) throw new Error(`src/**/${name}.js was not found`);
  return require(file);
}
function componentNamed(name) {
  const mod = moduleNamed(name);
  return mod.default || mod[name];
}
const source = name => {
  const file = findFile(name);
  return file ? fs.readFileSync(file, 'utf8') : '';
};
const REQUIRED = ['App', 'theme', 'format', 'EventListScreen', 'BookingScreen', 'AddEventScreen', 'EventRow'];
const missingFiles = () => REQUIRED.filter(n => !findFile(n));

const EventListScreen = props => React.createElement(componentNamed('EventListScreen'), props);
const BookingScreen = props => React.createElement(componentNamed('BookingScreen'), props);
const AddEventScreen = props => React.createElement(componentNamed('AddEventScreen'), props);

// ----- fixtures ---------------------------------------------------------------
const DAY = 24 * 60 * 60 * 1000;
const at = ms => store().Timestamp.fromMillis(ms);
function seed() {
  const now = Date.now();
  store().consoleSet('e-qawwali', { title: 'Qawwali Night', venue: 'Alhamra Hall', date: at(now + 3 * DAY), totalGuests: 7 });
  store().consoleSet('e-hack', { title: 'Campus Hackathon', venue: 'Arfa Tower', date: at(now + 1 * DAY), totalGuests: 1 });
  store().consoleSet('e-bazaar', { title: 'Book Bazaar', venue: 'Anarkali', date: at(now + 10 * DAY), totalGuests: 0 });
  store().consoleSet('e-old', { title: 'Old Meetup', venue: 'Library', date: at(now - 2 * DAY), totalGuests: 4 });
}
const nav = () => ({ navigate: jest.fn(), goBack: jest.fn(), push: jest.fn(), replace: jest.fn() });
const qawwaliRoute = { params: { eventId: 'e-qawwali', title: 'Qawwali Night' } };

async function renderList(navigation = nav()) {
  await render(<EventListScreen navigation={navigation} route={{ params: {} }} />);
  return navigation;
}
async function renderListLoaded(navigation) {
  const n = await renderList(navigation);
  await screen.findByTestId('event-row-e-qawwali');
  return n;
}
async function renderBooking(navigation = nav(), route = qawwaliRoute) {
  await render(<BookingScreen navigation={navigation} route={route} />);
  return navigation;
}
async function fillAndSend(name, guests) {
  if (name !== undefined) await fireEvent.changeText(screen.getByTestId('booking-name'), name);
  if (guests !== undefined) await fireEvent.changeText(screen.getByTestId('booking-guests'), guests);
  await fireEvent.press(screen.getByTestId('booking-submit'));
  await act(async () => { await Promise.resolve(); });
}
// All the text inside a node, flattened, so "7 guests" can be matched inside
// "Guests: 7 guests" without toHaveTextContent's exact match.
function textOf(node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (node.children) return node.children.map(textOf).join('');
  if (node.props && node.props.children !== undefined) return textOf(node.props.children);
  return '';
}
async function renderAdd(navigation = nav()) {
  await render(<AddEventScreen navigation={navigation} route={{ params: {} }} />);
  return navigation;
}
async function fillAndAdd({ title, venue, date, time }) {
  if (title !== undefined) await fireEvent.changeText(screen.getByTestId('add-title'), title);
  if (venue !== undefined) await fireEvent.changeText(screen.getByTestId('add-venue'), venue);
  if (date !== undefined) await fireEvent.changeText(screen.getByTestId('add-date'), date);
  if (time !== undefined) await fireEvent.changeText(screen.getByTestId('add-time'), time);
  await fireEvent.press(screen.getByTestId('add-submit'));
  await act(async () => { await Promise.resolve(); });
}
// Events added through the form (anything not seeded by the fixtures).
const addedEvents = () => [...store().docs.entries()]
  .filter(([p]) => /^events\/[^/]+$/.test(p) && !['events/e-qawwali', 'events/e-hack', 'events/e-bazaar', 'events/e-old'].includes(p))
  .map(([p, f]) => ({ id: p.split('/')[1], ...f }));
const GOOD = { title: 'Mushaira', venue: 'Lawrence Garden', date: '2031-01-05', time: '09:05' };
const styleOf = node => StyleSheet.flatten(node.props.style) || {};
const rowOrder = () => screen.getAllByTestId(/^event-row-/).map(n => n.props.testID);

beforeEach(() => { store().reset(); seed(); });

// =============================================================================
// Shared cases: you have these. Run them with `npm test`.
// =============================================================================

test('environment: the testing library is installed', () => {
  expect(typeof render).toBe('function');
  expect(typeof fireEvent.press).toBe('function');
});

test('Q0 every file is where the handout says it is', () => {
  expect(missingFiles()).toEqual([]);
});

// ----- Q1 The event list -----------------------------------------------------

test('Q1.1 the list screen shows its title', async () => {
  await renderList();
  expect(screen.getByTestId('events-screen')).toBeTruthy();
  expect(screen.getByTestId('events-title')).toHaveTextContent('Upcoming Events');
});

test('Q1.2 one row per upcoming event', async () => {
  await renderListLoaded();
  expect(screen.getAllByTestId(/^event-row-/)).toHaveLength(3);
});

test('Q1.3 a row shows the title, the venue and the guest count', async () => {
  await renderListLoaded();
  expect(screen.getByTestId('event-title-e-qawwali')).toHaveTextContent('Qawwali Night');
  expect(screen.getByTestId('event-venue-e-qawwali')).toHaveTextContent('Alhamra Hall');
  expect(screen.getByTestId('event-guests-e-qawwali')).toHaveTextContent('7 guests');
});

test('Q1.4 an event that has already happened is not listed', async () => {
  await renderListLoaded();
  expect(screen.queryByTestId('event-row-e-old')).toBeNull();
});

test('Q1.5 an event added in the Console appears without a reload', async () => {
  await renderListLoaded();
  await act(async () => {
    store().consoleSet('e-mushaira', { title: 'Mushaira', venue: 'Lawrence Garden', date: at(Date.now() + 5 * DAY), totalGuests: 2 });
  });
  expect(await screen.findByTestId('event-row-e-mushaira')).toBeTruthy();
  expect(screen.getAllByTestId(/^event-row-/)).toHaveLength(4);
});

test('Q1.6 a changed guest count shows without a reload', async () => {
  await renderListLoaded();
  await act(async () => {
    store().consoleSet('e-qawwali', { ...store().event('e-qawwali'), totalGuests: 12 });
  });
  await waitFor(() => expect(screen.getByTestId('event-guests-e-qawwali')).toHaveTextContent('12 guests'));
});

test('Q1.7 with no upcoming events the list says so', async () => {
  store().reset();
  await renderList();
  expect(await screen.findByTestId('events-empty')).toHaveTextContent('No upcoming events');
});

test('Q1.8 pressing a row opens Booking with the event id and title', async () => {
  const navigation = await renderListLoaded();
  await fireEvent.press(screen.getByTestId('event-row-e-qawwali'));
  expect(navigation.navigate).toHaveBeenCalledWith('Booking', expect.objectContaining({ eventId: 'e-qawwali', title: 'Qawwali Night' }));
});

test('Q1.9 the + Add button opens AddEvent', async () => {
  const navigation = await renderList();
  expect(textOf(screen.getByTestId('events-add'))).toContain('+ Add');
  await fireEvent.press(screen.getByTestId('events-add'));
  expect(navigation.navigate).toHaveBeenCalledWith('AddEvent');
});

// ----- Q2 The booking form ------------------------------------------------------

test('Q2.1 the form shows the event, two fields and the button', async () => {
  await renderBooking();
  expect(screen.getByTestId('booking-screen')).toBeTruthy();
  expect(screen.getByTestId('booking-title')).toHaveTextContent('Qawwali Night');
  expect(screen.getByTestId('booking-name')).toBeTruthy();
  expect(screen.getByTestId('booking-guests')).toBeTruthy();
  expect(textOf(screen.getByTestId('booking-submit'))).toContain('Book');
});

test('Q2.2 sending saves the reply in events/{eventId}/bookings', async () => {
  await renderBooking();
  await fillAndSend('Sara Ahmed', '3');
  await waitFor(() => expect(store().bookingsOf('e-qawwali')).toHaveLength(1));
  expect(store().bookingsOf('e-qawwali')[0]).toEqual(expect.objectContaining({ name: 'Sara Ahmed', guests: 3 }));
});

test("Q2.3 sending adds the guests to the event's totalGuests", async () => {
  await renderBooking();
  await fillAndSend('Sara Ahmed', '3');
  await waitFor(() => expect(store().event('e-qawwali').totalGuests).toBe(10));
});

test('Q2.4 after sending, the form goes back to the list', async () => {
  const navigation = await renderBooking();
  await fillAndSend('Sara Ahmed', '3');
  await waitFor(() => expect(navigation.goBack).toHaveBeenCalled());
});

test('Q2.5 an empty name shows an error and saves nothing', async () => {
  await renderBooking();
  await fillAndSend('', '2');
  expect(screen.getByTestId('booking-error')).toBeTruthy();
  expect(store().bookingsOf('e-qawwali')).toHaveLength(0);
  expect(store().event('e-qawwali').totalGuests).toBe(7);
});

// ----- Q4 The new-event form (numbered Q4 so Q3 stays the look) ---------------

test('Q4.1 the form shows four fields and the button', async () => {
  await renderAdd();
  for (const id of ['add-screen', 'add-title', 'add-venue', 'add-date', 'add-time']) {
    expect(screen.getByTestId(id)).toBeTruthy();
  }
  expect(textOf(screen.getByTestId('add-submit'))).toContain('Add Event');
});

test('Q4.2 a valid form adds the event, with totalGuests 0, and goes back', async () => {
  const navigation = await renderAdd();
  await fillAndAdd(GOOD);
  await waitFor(() => expect(addedEvents()).toHaveLength(1));
  const e = addedEvents()[0];
  expect(e).toEqual(expect.objectContaining({ title: 'Mushaira', venue: 'Lawrence Garden', totalGuests: 0 }));
  await waitFor(() => expect(navigation.goBack).toHaveBeenCalled());
});

test('Q4.3 an empty title shows an error and adds nothing', async () => {
  await renderAdd();
  await fillAndAdd({ ...GOOD, title: '' });
  expect(screen.getByTestId('add-error')).toBeTruthy();
  expect(addedEvents()).toHaveLength(0);
});

// ----- Q3 The look -------------------------------------------------------------

test('Q3.1 the list title is the accent colour, at 26', async () => {
  await renderList();
  const s = styleOf(screen.getByTestId('events-title'));
  expect(String(s.color).toUpperCase()).toBe('#6D28D9');
  expect(s.fontSize).toBe(26);
});

test('Q3.2 theme.js exports COLORS and SIZES with the contract values', () => {
  const { COLORS, SIZES } = moduleNamed('theme');
  expect(String(COLORS.accent).toUpperCase()).toBe('#6D28D9');
  expect(String(COLORS.background).toUpperCase()).toBe('#F6F3FB');
  expect(SIZES.title).toBe(26);
  expect(SIZES.radius).toBe(14);
});
