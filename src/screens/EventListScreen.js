
import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import EventRow from '../components/EventRow';
import TouchButton from '../components/TouchButton';
import Label from '../components/Label';

import { subscribeToEvents } from '../eventsApi';
import { COLORS, SIZES } from '../theme';

export default function EventListScreen({ navigation }) {

  // Stores events received from Firestore.
  const [events, setEvents] = useState(null);

  // Tracks whether Firebase returned an error.
  const [error, setError] = useState(false);

  // Start listening when the screen mounts.
  useEffect(() => {
    const unsubscribe = subscribeToEvents(
      updatedEvents => {
        setEvents(updatedEvents);
        setError(false);
      },
      () => {
        setError(true);
      }
    );

    // Stop listening when the screen unmounts.
    return unsubscribe;
  }, []);

  // Called when an event card is pressed.
  function openBooking(event) {
    navigation.navigate('Booking', {
      eventId: event.id,
      title: event.title,
    });
  }

  // Decide what appears below the heading.
  function renderContent() {
    if (error) {
      return (
        <Label testID="events-error" style={styles.message}>
          Could not load events.
        </Label>
      );
    }

    if (events === null) {
      return (
        <ActivityIndicator
          testID="events-loading"
          size="large"
          color={COLORS.accent}
        />
      );
    }

    if (events.length === 0) {
      return (
        <Label testID="events-empty" style={styles.message}>
          No upcoming events
        </Label>
      );
    }

    return (
      <FlatList
        data={events}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <EventRow
            event={item}
            onPress={() => openBooking(item)}
          />
        )}
      />
    );
  }

  return (
    <SafeAreaView
      testID="events-screen"
      style={styles.screen}
    >
      <View style={styles.header}>
        <Label
          testID="events-title"
          style={styles.heading}
        >
          Upcoming Events
        </Label>

        <TouchButton
          testID="events-add"
          label="+ Add"
          onPress={() => navigation.navigate('AddEvent')}
          activeOpacity={0.7}
          style={styles.addButton}
          textStyle={styles.addButtonText}
        />
      </View>

      {renderContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: SIZES.screenPad,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  heading: {
    fontSize: SIZES.title,
    fontWeight: '700',
    color: COLORS.accent,
  },

  addButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
  },

  addButtonText: {
    color: COLORS.onAccent,
    fontSize: SIZES.button,
    fontWeight: '700',
  },

  message: {
    fontSize: SIZES.input,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 30,
  },
});
