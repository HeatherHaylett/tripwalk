import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createContainer } from '@/core/di/container';
import { createLokiAdapter } from '@/test_utils';
import { Trip as TripModel } from '@/data/local/models/Trip';
import { useEditTripViewModel } from './useEditTripViewModel';

const OWNER = 'owner-a';

async function setup() {
  const { tripRepository, database } = createContainer(createLokiAdapter());
  const trip = await tripRepository.create(
    { tripName: 'First Trip', destination: 'Tokyo' },
    OWNER,
  );
  return { tripRepository, database, trip };
}

// Simulates a trip that has already been synced, so a later edit has
// something to flip back to 'pending'.
async function markSynced(
  database: ReturnType<typeof createContainer>['database'],
  tripId: string,
) {
  await database.write(async () => {
    const record = await database.get<TripModel>('trips').find(tripId);
    await record.update((trip) => {
      trip.syncState = 'synced';
    });
  });
}

test('is loading until the trip arrives, then pre-fills name and destination', async () => {
  const { tripRepository, trip } = await setup();
  // Hold the load open so the loading window is deterministic, not a race.
  const realGetById = tripRepository.getById.bind(tripRepository);
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  tripRepository.getById = async (id) => {
    await released;
    return realGetById(id);
  };

  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );
  expect(result.current.isLoading).toBe(true);

  await act(async () => {
    release();
  });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.tripName).toBe('First Trip');
  expect(result.current.destination).toBe('Tokyo');
  expect(result.current.notFound).toBe(false);
  expect(result.current.error).toBe('');
});

test('reports not-found instead of crashing when the trip does not exist', async () => {
  const { tripRepository } = await setup();

  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, 'no-such-trip'),
  );

  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.notFound).toBe(true);
  expect(result.current.error).toMatch(/not found/i);
});

test('submitting after not-found does not write anything', async () => {
  const { tripRepository } = await setup();
  const update = jest.spyOn(tripRepository, 'update');
  const onSaved = jest.fn();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, 'no-such-trip', onSaved),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(update).not.toHaveBeenCalled();
  expect(onSaved).not.toHaveBeenCalled();
});

test('reports a failed load without crashing', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const { tripRepository, trip } = await setup();
  tripRepository.getById = async () => {
    throw new Error('db failed');
  };

  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );

  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.error).toMatch(/could not load/i);
  expect(result.current.notFound).toBe(false);
  jest.restoreAllMocks();
});

test('after a failed load the form cannot be submitted, so nothing is overwritten', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const { tripRepository, trip } = await setup();
  tripRepository.getById = async () => {
    throw new Error('db failed');
  };
  const update = jest.spyOn(tripRepository, 'update');
  const onSaved = jest.fn();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId, onSaved),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.loadFailed).toBe(true);

  await act(async () => {
    result.current.setTripName('Typed anyway');
  });
  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(update).not.toHaveBeenCalled();
  expect(onSaved).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});

test('submitting saves the edited name and destination', async () => {
  const { tripRepository, trip } = await setup();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    result.current.setTripName('Second Trip');
    result.current.setDestination('Rome');
  });
  await act(async () => {
    await result.current.handleSubmit();
  });

  const saved = await tripRepository.getById(trip.tripId);
  expect(saved?.tripName).toBe('Second Trip');
  expect(saved?.destination).toBe('Rome');
});

test("the edited trip's syncStatus is pending", async () => {
  const { tripRepository, database, trip } = await setup();
  await markSynced(database, trip.tripId);
  expect((await tripRepository.getById(trip.tripId))?.syncStatus).toBe(
    'synced',
  );
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    result.current.setTripName('Second Trip');
  });
  await act(async () => {
    await result.current.handleSubmit();
  });

  expect((await tripRepository.getById(trip.tripId))?.syncStatus).toBe(
    'pending',
  );
});

test('an edit shows up in the My Trips list without a refresh', async () => {
  const { tripRepository, trip } = await setup();
  const emissions: string[][] = [];
  const subscription = tripRepository
    .observeAll(OWNER)
    .subscribe((trips) => emissions.push(trips.map((t) => t.tripName)));
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    result.current.setTripName('Second Trip');
  });
  await act(async () => {
    await result.current.handleSubmit();
  });

  await waitFor(() => expect(emissions.at(-1)).toEqual(['Second Trip']));
  subscription.unsubscribe();
});

test('calls onSaved after a successful save', async () => {
  const { tripRepository, trip } = await setup();
  const onSaved = jest.fn();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId, onSaved),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(onSaved).toHaveBeenCalledTimes(1);
});

test('a blank name shows the validation error and leaves the trip unchanged', async () => {
  const { tripRepository, trip } = await setup();
  const onSaved = jest.fn();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId, onSaved),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    result.current.setTripName('   ');
  });
  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(result.current.error).toBe('Trip name is required');
  expect(onSaved).not.toHaveBeenCalled();
  expect((await tripRepository.getById(trip.tripId))?.tripName).toBe(
    'First Trip',
  );
});

test('a failed save shows the error, does not call onSaved, and can be retried', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const { tripRepository, trip } = await setup();
  const realUpdate = tripRepository.update.bind(tripRepository);
  let failNext = true;
  tripRepository.update = async (id, changes) => {
    if (failNext) {
      failNext = false;
      throw new Error('disk full');
    }
    return realUpdate(id, changes);
  };
  const onSaved = jest.fn();
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId, onSaved),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(result.current.error).toBe('disk full');
  expect(result.current.isSubmitting).toBe(false);
  expect(onSaved).not.toHaveBeenCalled();

  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(onSaved).toHaveBeenCalledTimes(1);
  jest.restoreAllMocks();
});

test('a second submit while one is in flight saves only once', async () => {
  const { tripRepository, trip } = await setup();
  const realUpdate = tripRepository.update.bind(tripRepository);
  let calls = 0;
  let release: () => void = () => {};
  tripRepository.update = async (id, changes) => {
    calls += 1;
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    return realUpdate(id, changes);
  };
  const { result } = await renderHook(() =>
    useEditTripViewModel(tripRepository, trip.tripId),
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  let first!: Promise<void>;
  await act(async () => {
    first = result.current.handleSubmit();
    await result.current.handleSubmit();
  });
  await act(async () => {
    release();
    await first;
  });

  expect(calls).toBe(1);
});
