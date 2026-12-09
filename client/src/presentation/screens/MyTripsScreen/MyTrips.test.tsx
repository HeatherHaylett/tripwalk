import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import MyTrips from './MyTrips';
import { tripRepository } from '@/core/di/appContainer';
import { useSessionStore } from '@/core/session/sessionStore';

// See EditTrip.test.tsx: the native SQLite container is swapped for an
// in-memory one so the screen reads trips from a real repository.
jest.mock('@/core/di/appContainer', () => {
  const { createContainer } = require('@/core/di/container');
  const { createLokiAdapter } = require('@/test_utils');
  return createContainer(createLokiAdapter());
});

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const OWNER = 'owner-a';

beforeEach(() => {
  mockNavigate.mockClear();
  useSessionStore.setState({ userId: OWNER });
});

test('pressing Edit on a trip opens Edit Trip with that trip id', async () => {
  await tripRepository.create({ tripName: 'Other Trip', destination: 'Rome' }, OWNER);
  const trip = await tripRepository.create(
    { tripName: 'Target Trip', destination: 'Tokyo' },
    OWNER,
  );

  await render(<MyTrips />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Edit Target Trip' }));

  expect(mockNavigate).toHaveBeenCalledTimes(1);
  expect(mockNavigate).toHaveBeenCalledWith('EditTrip', { tripId: trip.tripId });
});

test('pressing Add trip opens New Trip', async () => {
  await render(<MyTrips />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Add trip' }));

  expect(mockNavigate).toHaveBeenCalledWith('NewTrip');
});

describe('deleting a trip', () => {
  test('confirming removes the trip from the list and the database', async () => {
    const trip = await tripRepository.create({ tripName: 'Doomed Trip', destination: 'Tokyo' }, OWNER);
    await render(<MyTrips />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Doomed Trip' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Confirm delete' }));

    await waitFor(() => expect(screen.queryByText('Doomed Trip')).toBeNull());
    expect(await tripRepository.getById(trip.tripId)).toBeNull();
  });

  test('cancelling leaves the trip in the list and the database', async () => {
    const trip = await tripRepository.create({ tripName: 'Kept Trip', destination: 'Rome' }, OWNER);
    await render(<MyTrips />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Delete Kept Trip' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancel delete' }));

    expect(screen.getByText('Kept Trip')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm delete' })).toBeNull();
    expect(await tripRepository.getById(trip.tripId)).not.toBeNull();
  });
});
