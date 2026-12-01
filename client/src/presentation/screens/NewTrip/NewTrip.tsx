import { TextInput, Button, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNewTripViewModel } from './useNewTripViewModel';
import { tripRepository } from '@/core/di/appContainer';
import type { RootStackParamList } from '../../navigation/types';

export default function NewTrip() {
    const navigation =
        useNavigation<NativeStackNavigationProp<RootStackParamList, 'NewTrip'>>();
    const { tripName, setTripName, destination, setDestination, error, isSubmitting, handleSubmit } =
        useNewTripViewModel(tripRepository, () => navigation.goBack());

    return (
        <View>
            <TextInput value={tripName} onChangeText={setTripName} placeholder="Trip name" />
            <TextInput value={destination} onChangeText={setDestination} placeholder="Destination" />
            {error && <Text>{error}</Text>}
            <Button
                title="Create Trip"
                onPress={handleSubmit}
                disabled={isSubmitting}
                accessibilityState={{ disabled: isSubmitting }}
            />
        </View>
    );
}
