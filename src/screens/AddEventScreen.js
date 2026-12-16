
import React, { useState } from 'react';

import {
  StyleSheet,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import Field from '../components/Field';
import Label from '../components/Label';
import TouchButton from '../components/TouchButton';

import { COLORS, SIZES } from '../theme';
import { parseEventDate } from '../format';
import { addEvent } from '../eventsApi';

export default function AddEventScreen({ navigation }) {

  // Store the four input values.
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('');
  const [dateText, setDateText] = useState('');
  const [timeText, setTimeText] = useState('');

  // Store error and loading information.
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Called when the Add Event button is pressed.
  async function handleAddEvent() {

    if (saving) {
      return;
    }

    // Remove leading and trailing spaces.
    const cleanTitle = title.trim();
    const cleanVenue = venue.trim();

    // Validation 1: Check the title.
    if (cleanTitle.length === 0) {
      setError('Enter a title.');
      return;
    }

    // Validation 2: Check the venue.
    if (cleanVenue.length === 0) {
      setError('Enter a venue.');
      return;
    }

    // Validation 3: Check the date and time.
    const eventDate = parseEventDate(
      dateText.trim(),
      timeText.trim()
    );

    if (eventDate === null) {
      setError(
        'Enter the date as YYYY-MM-DD and the time as HH:MM.'
      );
      return;
    }

    // Validation 4: Event must be in the future.
    if (eventDate <= new Date()) {
      setError('The event must be in the future.');
      return;
    }

    // All validations passed.
    setError('');
    setSaving(true);

    try {
      // Save the event to Firestore.
      await addEvent(
        cleanTitle,
        cleanVenue,
        eventDate
      );

      // Return to the Upcoming Events screen.
      navigation.goBack();

    } catch (err) {
      setError('Could not add the event. Try again.');
      setSaving(false);
    }
  }

  return (
    <SafeAreaView
      testID="add-screen"
      style={styles.screen}
    >
      <TouchButton
        testID="add-back"
        label="‹ Back"
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        style={styles.backButton}
        textStyle={styles.backText}
      />

      <Label style={styles.heading}>
        New Event
      </Label>

      <View style={styles.form}>

        <Field
          testID="add-title"
          label="Event title"
          placeholder="Enter event title"
          value={title}
          onChangeText={setTitle}
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        <Field
          testID="add-venue"
          label="Venue"
          placeholder="Enter venue"
          value={venue}
          onChangeText={setVenue}
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        <Field
          testID="add-date"
          label="Date (YYYY-MM-DD)"
          placeholder="2026-12-20"
          value={dateText}
          onChangeText={setDateText}
          keyboardType="numbers-and-punctuation"
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        <Field
          testID="add-time"
          label="Time (HH:MM)"
          placeholder="14:30"
          value={timeText}
          onChangeText={setTimeText}
          keyboardType="numbers-and-punctuation"
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        {error ? (
          <Label
            testID="add-error"
            style={styles.error}
          >
            {error}
          </Label>
        ) : null}

        <TouchButton
          testID="add-submit"
          label={saving ? 'Adding...' : 'Add Event'}
          onPress={handleAddEvent}
          disabled={saving}
          activeOpacity={0.7}
          style={styles.button}
          textStyle={styles.buttonText}
        />

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: SIZES.screenPad,
    backgroundColor: COLORS.background,
  },

  backButton: {
    marginBottom: 20,
  },

  backText: {
    color: COLORS.accent,
    fontSize: SIZES.button,
    fontWeight: '600',
  },

  heading: {
    fontSize: SIZES.title,
    fontWeight: '700',
    color: COLORS.accent,
    marginBottom: 24,
  },

  form: {
    gap: 16,
  },

  field: {
    gap: 8,
  },

  label: {
    fontSize: SIZES.label,
    fontWeight: '600',
    color: COLORS.text,
  },

  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.card,
    padding: 14,
    fontSize: SIZES.input,
    color: COLORS.text,
  },

  error: {
    color: COLORS.error,
    fontSize: SIZES.label,
  },

  button: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radius,
    padding: 16,
    alignItems: 'center',
  },

  buttonText: {
    color: COLORS.onAccent,
    fontSize: SIZES.button,
    fontWeight: '700',
  },
});
