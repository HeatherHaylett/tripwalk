import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FontGate } from './components/FontGate/FontGate';
import { RootNavigator } from './navigation/RootNavigator';

// Swipeable rows (My Trips) need gesture handler's root view above them.
export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <FontGate>
        <RootNavigator />
      </FontGate>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
