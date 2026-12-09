import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EditTrip from './EditTrip';
import { tripRepository } from '@/core/di/appContainer';

// The app container opens the native SQLite adapter, which can't run under
// Jest. Swap in the same container wired to an in-memory database, so the
// screen still talks to a real repository and database.
jest.mock('@/core/di/appContainer', () => {
  const { createContainer } = require('@/core/di/container');
  const { createLokiAdapter } = require('@/test_utils');
  return createContainer(createLokiAdapter());
});

// Navigation is the boundary this screen is tested against: only the route
// params it receives and the goBack it calls.
const mockGoBack = jest.fn();
let mockTripId = '';
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: { tripId: mockTripId } }),
}));

const OWNER = 'owner-a';

async function createTrip(tripName = 'First Trip', destination = 'Tokyo') {
  const trip = await tripRepository.create({ tripName, destination }, OWNER);
  mockTripId = trip.tripId;
  return trip;
}

beforeEach(() => {
  mockGoBack.mockClear();
});

test('shows a loading indicator, then the form pre-filled with the trip', async () => {
  await createTrip();
  // Hold the load open so the loading window is deterministic, not a race.
  const realGetById = tripRepository.getById.bind(tripRepository);
  let releaseLoad!: () => void;
  const loadHeld = new Promise<void>((resolve) => {
    releaseLoad = resolve;
  });
  tripRepository.getById = async (id) => {
    await loadHeld;
    return realGetById(id);
  };

  await render(<EditTrip />);
  expect(screen.getByLabelText('Loading trip')).toBeTruthy();
  await act(async () => {
    releaseLoad();
  });

  expect(await screen.findByLabelText('Trip name')).toHaveDisplayValue('First Trip');
  expect(screen.getByLabelText('Destination')).toHaveDisplayValue('Tokyo');
  expect(screen.queryByLabelText('Loading trip')).toBeNull();
  expect(screen.getByRole('button', { name: 'Save Trip' })).toBeTruthy();
  tripRepository.getById = realGetById;
});

test('saving writes the edits and goes back', async () => {
  const trip = await createTrip();
  await render(<EditTrip />);
  const nameInput = await screen.findByLabelText('Trip name');

  await fireEvent.changeText(nameInput, 'Edited Trip');
  await fireEvent.changeText(screen.getByLabelText('Destination'), 'Lisbon');
  await fireEvent.press(screen.getByRole('button', { name: 'Save Trip' }));

  await waitFor(() => expect(mockGoBack).toHaveBeenCalledTimes(1));
  const saved = await tripRepository.getById(trip.tripId);
  expect(saved?.tripName).toBe('Edited Trip');
  expect(saved?.destination).toBe('Lisbon');
});

test('a blank name shows a validation alert and stays on the screen', async () => {
  await createTrip();
  await render(<EditTrip />);
  const nameInput = await screen.findByLabelText('Trip name');

  await fireEvent.changeText(nameInput, '   ');
  await fireEvent.press(screen.getByRole('button', { name: 'Save Trip' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Trip name is required');
  expect(mockGoBack).not.toHaveBeenCalled();
});

test('a trip that does not exist shows a not-found alert and no form', async () => {
  mockTripId = 'no-such-trip';

  await render(<EditTrip />);

  expect(await screen.findByRole('alert')).toHaveTextContent(/not found/i);
  expect(screen.queryByLabelText('Trip name')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save Trip' })).toBeNull();
});

test('Go back on the not-found screen navigates back', async () => {
  mockTripId = 'no-such-trip';
  await render(<EditTrip />);
  await screen.findByRole('alert');

  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));

  expect(mockGoBack).toHaveBeenCalledTimes(1);
});

test('a failed load shows the error and no editable form', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const trip = await createTrip();
  const realGetById = tripRepository.getById;
  tripRepository.getById = async () => {
    throw new Error('db failed');
  };

  await render(<EditTrip />);

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not load/i);
  expect(screen.queryByLabelText('Trip name')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save Trip' })).toBeNull();
  expect(trip.tripId).toBe(mockTripId);
  tripRepository.getById = realGetById;
  jest.restoreAllMocks();
});

test('Save is disabled while the save is in flight', async () => {
  await createTrip();
  const realUpdate = tripRepository.update.bind(tripRepository);
  let release!: () => void;
  tripRepository.update = async (id, changes) => {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    return realUpdate(id, changes);
  };
  await render(<EditTrip />);
  await screen.findByLabelText('Trip name');

  // Not awaited: the press only settles once the held save is released.
  const pressed = fireEvent.press(screen.getByRole('button', { name: 'Save Trip' }));

  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save Trip' })).toBeDisabled(),
  );
  await act(async () => {
    release();
    await pressed;
  });
});
