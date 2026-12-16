import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import EventListScreen from './screens/EventListScreen';
import BookingScreen from './screens/BookingScreen';
import AddEventScreen from './screens/AddEventScreen';
import { COLORS } from './theme';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Events"
          screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Events" component={EventListScreen} />
          <Stack.Screen name="Booking" component={BookingScreen} />
          <Stack.Screen name="AddEvent" component={AddEventScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
