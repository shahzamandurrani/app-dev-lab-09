
import React from 'react';
import { StyleSheet } from 'react-native';

import Touchable from './Touchable';
import Label from './Label';

import { COLORS, SIZES } from '../theme';
import { formatEventDate, guestLabel } from '../format';

export default function EventRow({ event, onPress }) {
  return (
    <Touchable
      testID={`event-row-${event.id}`}
      onPress={onPress}
      activeOpacity={0.7}
      style={styles.card}
    >
      <Label
        testID={`event-title-${event.id}`}
        style={styles.title}
      >
        {event.title}
      </Label>

      <Label
        testID={`event-date-${event.id}`}
        style={styles.meta}
      >
        {formatEventDate(event.date)}
      </Label>

      <Label
        testID={`event-venue-${event.id}`}
        style={styles.meta}
      >
        {event.venue}
      </Label>

      <Label
        testID={`event-guests-${event.id}`}
        style={styles.guests}
      >
        {guestLabel(event.totalGuests ?? 0)}
      </Label>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: SIZES.rowGap,
  },

  title: {
    fontSize: SIZES.rowTitle,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },

  meta: {
    fontSize: SIZES.rowMeta,
    color: COLORS.muted,
    marginBottom: 4,
  },

  guests: {
    fontSize: SIZES.rowMeta,
    color: COLORS.accent,
    fontWeight: '700',
    marginTop: 6,
  },
});
