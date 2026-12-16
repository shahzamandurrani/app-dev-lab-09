/**
 * Touchable -- a TouchableOpacity that holds children rather than a label.
 *
 * `TouchButton` is the right thing for a button, which is one piece of text you
 * press. This is the right thing for a row you press: a card with a name on one
 * line and a detail on the next, where the pressable thing is the whole card.
 *
 * Press feedback is the TouchableOpacity's own fade, and how far it fades is the
 * `activeOpacity` prop -- not a style.
 */
import React from 'react';
import {TouchableOpacity} from 'react-native';

export default function Touchable({
  onPress,
  style,
  activeOpacity,
  children,
  ...rest
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={activeOpacity}
      style={style}
      {...rest}>
      {children}
    </TouchableOpacity>
  );
}
