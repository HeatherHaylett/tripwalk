import { memo, useCallback } from 'react';
import { ActivityIndicator, Button, FlatList, ListRenderItem, Modal, StyleSheet, Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { Trip } from '@/domain/entities/Trip';

const keyExtractor = (item: Trip) => item.tripId;
interface TripRowProps {
  trip: Trip;
  onEditTrip: (tripId: string) => void;
  onRequestDelete: (tripId: string) => void;
}

// Memoized so the row's handlers (and the swipe action) are stable per trip
// and list rows don't re-render when unrelated state changes.
const TripRow = memo(function TripRow({ trip, onEditTrip, onRequestDelete }: TripRowProps) {
  const onPressEdit = useCallback(() => onEditTrip(trip.tripId), [onEditTrip, trip.tripId]);
  const onPressDelete = useCallback(() => onRequestDelete(trip.tripId), [onRequestDelete, trip.tripId]);
  const renderRightActions = useCallback(
    () => (
      <View style={styles.deleteAction}>
        <Button
          title="Delete"
          color="#d00"
          accessibilityLabel={`Delete ${trip.tripName}`}
          onPress={onPressDelete}
        />
      </View>
    ),
    [trip.tripName, onPressDelete],
  );
  return (
    <Swipeable renderRightActions={renderRightActions} overshootRight={false}>
      <View style={styles.row}>
        <Text>{trip.tripName}</Text>
        <Text>{trip.destination}</Text>
        <Button title="Edit" accessibilityLabel={`Edit ${trip.tripName}`} onPress={onPressEdit} />
      </View>
    </Swipeable>
  );
});

const emptyList = () => {
  return (
    <View>
      <Text>You don't have any trips yet.</Text>
    </View>
  )
}

interface MyTripsViewProps {
  trips: Trip[];
  error: string;
  loading: boolean;
  onAddTrip: () => void;
  onEditTrip: (tripId: string) => void;
  onRequestDelete: (tripId: string) => void;
  pendingDelete: Trip | null;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}

// Pure rendering: everything arrives through props, so it can be rendered in a
// test or a preview without a repository or database.
export function MyTripsView({
  trips, error, loading, onAddTrip, onEditTrip,
  onRequestDelete, pendingDelete, onConfirmDelete, onCancelDelete,
}: MyTripsViewProps) {
  const renderTripRow: ListRenderItem<Trip> = useCallback(
    ({ item }) => <TripRow trip={item} onEditTrip={onEditTrip} onRequestDelete={onRequestDelete} />,
    [onEditTrip, onRequestDelete],
  );
  return (
    <View style={styles.container}>
      <Button title="Add trip" accessibilityLabel="Add trip" onPress={onAddTrip} />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {loading ? (
        <ActivityIndicator
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Loading trips"
        />
      ) : null}
      <FlatList
        data={trips}
        renderItem={renderTripRow}
        keyExtractor={keyExtractor}
        ListEmptyComponent={!loading && !error ? emptyList : null}
      />
      <Modal visible={pendingDelete !== null} transparent animationType="fade" onRequestClose={onCancelDelete}>
        <View style={styles.backdrop}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <Text>{`Delete "${pendingDelete?.tripName ?? ''}"? This can't be undone.`}</Text>
            <Button title="Cancel" accessibilityLabel="Cancel delete" onPress={onCancelDelete} />
            <Button title="Delete" color="#d00" accessibilityLabel="Confirm delete" onPress={onConfirmDelete} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    backgroundColor: '#fff',
  },
  deleteAction: {
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 24,
  },
  dialog: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
  },
});
