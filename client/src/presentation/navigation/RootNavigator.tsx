import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MyTrips from '../screens/MyTripsScreen/MyTrips';
import NewTrip from '../screens/NewTrip/NewTrip';
import EditTrip from '../screens/EditTrip/EditTrip';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="MyTrips">
        <Stack.Screen name="MyTrips" component={MyTrips} options={{ title: 'My Trips' }} />
        <Stack.Screen
          name="NewTrip"
          component={NewTrip}
          options={{ title: 'New Trip', presentation: 'modal' }}
        />
        <Stack.Screen
          name="EditTrip"
          component={EditTrip}
          options={{ title: 'Edit Trip', presentation: 'modal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
