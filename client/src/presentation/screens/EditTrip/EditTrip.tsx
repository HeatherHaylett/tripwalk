import { ActivityIndicator, TextInput, Button, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type {
    NativeStackNavigationProp,
    NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { useEditTripViewModel } from './useEditTripViewModel';
import { tripRepository } from '@/core/di/appContainer';
import type { RootStackParamList } from '../../navigation/types';

export default function EditTrip() {
    const navigation =
        useNavigation<NativeStackNavigationProp<RootStackParamList, 'EditTrip'>>();
    const { params } = useRoute<NativeStackScreenProps<RootStackParamList, 'EditTrip'>['route']>();
    const {
        tripName,
        setTripName,
        destination,
        setDestination,
        isLoading,
        notFound,
        loadFailed,
        error,
        isSubmitting,
        handleSubmit,
    } = useEditTripViewModel(tripRepository, params.tripId, () => navigation.goBack());

    if (isLoading) {
        return (
            <View>
                <ActivityIndicator accessible accessibilityLabel="Loading trip" />
            </View>
        );
    }

    if (notFound || loadFailed) {
        return (
            <View>
                <Text accessibilityRole="alert">{error}</Text>
                <Button
                    title="Go back"
                    onPress={() => navigation.goBack()}
                    accessibilityLabel="Go back"
                />
            </View>
        );
    }

    return (
        <View>
            <TextInput
                value={tripName}
                onChangeText={setTripName}
                placeholder="Trip name"
                accessibilityLabel="Trip name"
            />
            <TextInput
                value={destination}
                onChangeText={setDestination}
                placeholder="Destination"
                accessibilityLabel="Destination"
            />
            {error ? <Text accessibilityRole="alert">{error}</Text> : null}
            <Button
                title="Save Trip"
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityState={{ disabled: isSubmitting }}
            />
        </View>
    );
}
