/**
 * Field -- a labelled TextInput.
 *
 * A caption above a box the user types into. Like every component here it
 * carries no styling of its own: `style` is the wrapper, `labelStyle` the
 * caption, `inputStyle` the box itself.
 *
 * Everything you do not name here is forwarded to the TextInput, so `testID`,
 * `placeholder`, `value`, `onChangeText`, `keyboardType` and `autoCapitalize`
 * all behave exactly as they would on a plain TextInput. That matters for
 * marking: `testID` lands on the input, which is the element a test types into.
 */
import React from 'react';
import {Text, TextInput, View} from 'react-native';

export default function Field({label, style, labelStyle, inputStyle, ...rest}) {
  return (
    <View style={style}>
      {label ? <Text style={labelStyle}>{label}</Text> : null}
      <TextInput style={inputStyle} {...rest} />
    </View>
  );
}
