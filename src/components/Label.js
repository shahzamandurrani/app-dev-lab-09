/**
 * Label -- a Text.
 *
 * Every piece of text on screen has to sit inside one of these; a bare string
 * loose in a View is an error in React Native. Size, weight and colour all
 * arrive through `style`.
 */
import React from 'react';
import {Text} from 'react-native';

export default function Label({style, children, ...rest}) {
  return (
    <Text style={style} {...rest}>
      {children}
    </Text>
  );
}
