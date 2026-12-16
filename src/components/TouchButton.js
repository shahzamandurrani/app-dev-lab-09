/**
 * TouchButton -- a TouchableOpacity with a label.
 *
 * Its press feedback does not come from a style at all: a TouchableOpacity
 * fades itself while held, and how far it fades is the `activeOpacity` prop.
 */
import React from 'react';
import {Text, TouchableOpacity} from 'react-native';

export default function TouchButton({
  label,
  onPress,
  style,
  textStyle,
  activeOpacity,
  ...rest
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={activeOpacity}
      style={style}
      {...rest}>
      <Text style={textStyle}>{label}</Text>
    </TouchableOpacity>
  );
}
