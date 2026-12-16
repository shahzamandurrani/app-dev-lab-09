
import React, { useState } from 'react';

import {
  StyleSheet,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import Field from '../components/Field';
import Label from '../components/Label';
import TouchButton from '../components/TouchButton';

import { addBooking } from '../eventsApi';
import { COLORS, SIZES } from '../theme';

export default function BookingScreen({ route, navigation }) {

  // Get the selected event from navigation.
  const { eventId, title } = route.params;

  // Form state.
  const [name, setName] = useState('');
  const [guests, setGuests] = useState('1');

  // Error and loading state.
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Runs when the user presses Book.
  async function handleBooking() {

    if (saving) {
      return;
    }

    // Remove unnecessary spaces from the name.
    const cleanName = name.trim();

    // Check that a name was entered.
    if (cleanName.length === 0) {
      setError('Enter your name.');
      return;
    }

    // Check that guests is a whole number from 1 to 10.
    if (
      !/^\d+$/.test(guests) ||
      Number(guests) < 1 ||
      Number(guests) > 10
    ) {
      setError('Guests must be a whole number from 1 to 10.');
      return;
    }

    // Input is valid. Start saving.
    setError('');
    setSaving(true);

    try {
      await addBooking(
        eventId,
        cleanName,
        Number(guests)
      );

      // Go back after successful saving.
      navigation.goBack();

    } catch (err) {
      // Keep the form open if saving fails.
      setError('Could not save your booking. Try again.');
      setSaving(false);
    }
  }

  return (
    <SafeAreaView
      testID="booking-screen"
      style={styles.screen}
    >
      <TouchButton
        testID="booking-back"
        label="‹ Back"
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        style={styles.backButton}
        textStyle={styles.backText}
      />

      <Label
        testID="booking-title"
        style={styles.heading}
      >
        {title}
      </Label>

      <View style={styles.form}>

        <Field
          testID="booking-name"
          label="Your name"
          placeholder="Enter your name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        <Field
          testID="booking-guests"
          label="Number of guests"
          placeholder="1 to 10"
          value={guests}
          onChangeText={setGuests}
          keyboardType="number-pad"
          style={styles.field}
          labelStyle={styles.label}
          inputStyle={styles.input}
        />

        {error ? (
          <Label
            testID="booking-error"
            style={styles.error}
          >
            {error}
          </Label>
        ) : null}

        <TouchButton
          testID="booking-submit"
          label={saving ? 'Booking...' : 'Book'}
          onPress={handleBooking}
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
    fontSize: SIZES.button,
    color: COLORS.accent,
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
    color: COLORS.text,
    fontWeight: '600',
  },

  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radius,
    padding: 14,
    fontSize: SIZES.input,
    color: COLORS.text,
  },

  error: {
    fontSize: SIZES.label,
    color: COLORS.error,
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
