import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMyTripsViewModel } from './useMyTripsViewModel';
import { MyTripsView } from './MyTripsView';
import { tripRepository } from '@/core/di/appContainer';
import type { RootStackParamList } from '../../navigation/types';

// Wires the viewmodel (and the real repository) to the pure view, and
// navigation to the view's callbacks.
export default function MyTrips() {
    const navigation =
        useNavigation<NativeStackNavigationProp<RootStackParamList, 'MyTrips'>>();
    const {
        myTrips, error, isLoading, pendingDelete, requestDelete, confirmDelete, cancelDelete,
    } = useMyTripsViewModel(tripRepository);

    const onEditTrip = useCallback(
        (tripId: string) => navigation.navigate('EditTrip', { tripId }),
        [navigation],
    );

    return (
        <MyTripsView
            trips={myTrips}
            error={error}
            loading={isLoading}
            onAddTrip={() => navigation.navigate('NewTrip')}
            onEditTrip={onEditTrip}
            onRequestDelete={requestDelete}
            pendingDelete={pendingDelete}
            onConfirmDelete={confirmDelete}
            onCancelDelete={cancelDelete}
        />
    );
}
