/**
 * Box -- a View.
 *
 * A container that draws nothing on its own. It is how you group things, and
 * how you lay them out. Give it a `style` and it becomes whatever you need:
 * a screen background, a row, a card, a circle.
 *
 * Every prop you do not name here is forwarded, so `testID` and the rest work
 * exactly as they would on a plain View.
 */
import React from 'react';
import {View} from 'react-native';

export default function Box({style, children, ...rest}) {
  return (
    <View style={style} {...rest}>
      {children}
    </View>
  );
}
