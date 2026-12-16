import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  writeBatch,
  increment,
  serverTimestamp,
  addDoc,
} from '@react-native-firebase/firestore';

// Subscribe to upcoming events in real time.
export function subscribeToEvents(onEvents, onError) {
  // Step 1: Connect to our Firestore database.
  const db = getFirestore();

  // Step 2: Reference the "events" collection.
  const eventsRef = collection(db, 'events');

  // Step 3: Build our Firestore query.
  const upcomingQuery = query(
    eventsRef,
    where('date', '>=', Timestamp.now()),
    orderBy('date', 'asc'),
  );

  // Step 4: Listen for updates from Firestore.
  return onSnapshot(
    upcomingQuery,

    snapshot => {
      // Step 5: Convert Firestore documents into JS objects.
      const events = snapshot.docs.map(docSnap => {
        const data = docSnap.data();

        return {
          id: docSnap.id,
          title: data.title,
          venue: data.venue,
          date: data.date.toDate(),
          totalGuests: data.totalGuests,
        };
      });

      // Step 6: Send the updated events to the screen.
      onEvents(events);
    },

    // Report Firestore errors to the calling screen.
    onError,
  );
}

// We'll implement this in a later step.

export async function addBooking(eventId, name, guests) {
  // Get the Firestore database.
  const db = getFirestore();

  // Reference the event being booked.
  const eventRef = doc(db, 'events', eventId);

  // Create a new booking document reference.
  const bookingRef = doc(
    collection(db, 'events', eventId, 'bookings')
  );

  // Prepare a batch of database writes.
  const batch = writeBatch(db);

  // Save the booking information.
  batch.set(bookingRef, {
    name: name,
    guests: guests,
    createdAt: serverTimestamp(),
  });

  // Increase the event's total guest count.
  batch.update(eventRef, {
    totalGuests: increment(guests),
  });

  // Execute both operations together.
  await batch.commit();
}


// We'll implement this in a later step.

export async function addEvent(title, venue, date) {

  // Step 1: Get the Firestore database.
  const db = getFirestore();

  // Step 2: Reference the events collection.
  const eventsRef = collection(db, 'events');

  // Step 3: Add a new document to Firestore.
  const newEvent = await addDoc(eventsRef, {
    title: title,
    venue: venue,
    date: Timestamp.fromDate(date),
    totalGuests: 0,
  });

  // Step 4: Return the newly created document reference.
  return newEvent;
}
