import { TripRepository } from '../../../domain/usecases/TripRepository';
import { Trip, NewTripInput } from '../../../domain/entities/Trip';
import * as Crypto from 'expo-crypto';
import { renderHook, act } from '@testing-library/react-native';
import { useNewTripViewModel } from './useNewTripViewModel';
import { useSessionStore } from '@/core/session/sessionStore';
import { Observable } from 'rxjs';

export class TripRepositoryTest implements TripRepository {
  lastInput: NewTripInput;
  lastOwnerId: string;
  constructor() {
    this.lastInput = { tripName: '', destination: '' };
    this.lastOwnerId = '';
  }

  async create(input: NewTripInput, ownerId: string): Promise<Trip> {
    this.lastInput = input;
    this.lastOwnerId = ownerId;
    return {
      tripId: Crypto.randomUUID(),
      ownerId: ownerId,
      tripName: input.tripName,
      destination: input.destination,
      isPublic: false,
      clientCreatedAt: Date.now(),
      serverCreatedAt: null,
      syncStatus: 'pending',
    };
  }
  async update(tripId: string, changes: Partial<NewTripInput>): Promise<Trip> {
    throw new Error('not implemented');
  }
  async delete(tripId: string): Promise<void> {
    throw new Error('not implemented');
  }
  async getById(tripId: string): Promise<Trip | null> {
    throw new Error('not implemented');
  }
  observeAll(ownerId: string): Observable<Trip[]> {
    throw new Error('not implemented');
  }
}

const ownerId = useSessionStore.getState().userId;

test('submitting valid input calls through with the right ownerId and input shape.', async () => {
  const tripRepositoryTest: TripRepositoryTest = new TripRepositoryTest();

  const { result } = await renderHook(() =>
    useNewTripViewModel(tripRepositoryTest),
  );
  await act(() => {
    result.current.setTripName('First trip');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(tripRepositoryTest.lastInput).toStrictEqual({
    tripName: 'First trip',
    destination: 'Tokyo',
  });
  expect(tripRepositoryTest.lastOwnerId).toBe(ownerId);
});

test('calls onCreated after a trip is created successfully.', async () => {
  const onCreated = jest.fn();
  const { result } = await renderHook(() =>
    useNewTripViewModel(new TripRepositoryTest(), onCreated),
  );
  await act(() => {
    result.current.setTripName('First trip');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(onCreated).toHaveBeenCalledTimes(1);
});

test('does not call onCreated when validation fails.', async () => {
  const onCreated = jest.fn();
  const { result } = await renderHook(() =>
    useNewTripViewModel(new TripRepositoryTest(), onCreated),
  );
  await act(() => {
    result.current.setTripName('');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(onCreated).not.toHaveBeenCalled();
});

test('does not call onCreated when the repository fails to create.', async () => {
  const failingRepository = new TripRepositoryTest();
  failingRepository.create = async () => {
    throw new Error('disk full');
  };
  const onCreated = jest.fn();
  const { result } = await renderHook(() =>
    useNewTripViewModel(failingRepository, onCreated),
  );
  await act(() => {
    result.current.setTripName('First trip');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit();
  });

  expect(onCreated).not.toHaveBeenCalled();
  expect(result.current.error).toBe('disk full');
});

test('a throwing onCreated is not reported as a failed create.', async () => {
  const onCreated = jest.fn(() => {
    throw new Error('navigation torn down');
  });
  const { result } = await renderHook(() =>
    useNewTripViewModel(new TripRepositoryTest(), onCreated),
  );
  await act(() => {
    result.current.setTripName('First trip');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit().catch(() => {});
  });

  expect(result.current.error).toBe('');
});

test('an empty/whitespace tripName surfaces the existing validation error without reaching the repository.', async () => {
  const tripRepositoryTest: TripRepositoryTest = new TripRepositoryTest();
  const { result } = await renderHook(() =>
    useNewTripViewModel(tripRepositoryTest),
  );
  await act(() => {
    result.current.setTripName('');
    result.current.setDestination('Tokyo');
  });

  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(result.current.error).toBe('Trip name is required');
  expect(tripRepositoryTest.lastOwnerId).toBe('');
});

describe('submitting guard', () => {
  // A repository whose create() stays pending until release() is called, so a
  // test can fire a second submit while the first is still in flight.
  class HeldOpenRepository extends TripRepositoryTest {
    createCalls = 0;
    release: () => void = () => {};
    async create(input: NewTripInput, ownerId: string): Promise<Trip> {
      this.createCalls += 1;
      await new Promise<void>((resolve) => {
        this.release = resolve;
      });
      return super.create(input, ownerId);
    }
  }

  async function fillForm(result: {
    current: ReturnType<typeof useNewTripViewModel>;
  }) {
    await act(() => {
      result.current.setTripName('First trip');
      result.current.setDestination('Tokyo');
    });
  }

  test('a second submit while one is in flight does not create another trip.', async () => {
    const repository = new HeldOpenRepository();
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await fillForm(result);

    let first: Promise<void>;
    await act(async () => {
      first = result.current.handleSubmit();
      await result.current.handleSubmit();
    });
    await act(async () => {
      repository.release();
      await first;
    });

    expect(repository.createCalls).toBe(1);
  });

  test('isSubmitting is true while in flight and stays true after success, while the screen dismisses.', async () => {
    const repository = new HeldOpenRepository();
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await fillForm(result);
    expect(result.current.isSubmitting).toBe(false);

    let submit: Promise<void>;
    await act(async () => {
      submit = result.current.handleSubmit();
    });
    expect(result.current.isSubmitting).toBe(true);

    await act(async () => {
      repository.release();
      await submit;
    });
    // The form is done once a trip is created. Staying locked closes the window
    // where a tap during the dismiss animation could create a second trip.
    expect(result.current.isSubmitting).toBe(true);
  });

  test('a second submit after a successful create does not create another trip.', async () => {
    const repository = new HeldOpenRepository();
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await fillForm(result);

    await act(async () => {
      const submit = result.current.handleSubmit();
      repository.release();
      await submit;
    });
    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(repository.createCalls).toBe(1);
  });

  test('a submit after a validation error can be retried.', async () => {
    const repository = new TripRepositoryTest();
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await act(() => {
      result.current.setTripName('');
      result.current.setDestination('Tokyo');
    });
    await act(async () => {
      await result.current.handleSubmit();
    });
    expect(result.current.error).toBe('Trip name is required');
    expect(result.current.isSubmitting).toBe(false);

    await act(() => {
      result.current.setTripName('First trip');
    });
    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(repository.lastInput.tripName).toBe('First trip');
  });

  test('a rejection that is not an Error still unlocks the form.', async () => {
    const repository = new TripRepositoryTest();
    const realCreate = repository.create.bind(repository);
    let failNext = true;
    repository.create = async (input, ownerId) => {
      if (failNext) {
        failNext = false;
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw undefined;
      }
      return realCreate(input, ownerId);
    };
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await fillForm(result);

    await act(async () => {
      await result.current.handleSubmit();
    });
    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.error).not.toBe('');

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(repository.lastInput.tripName).toBe('First trip');
  });

  test('a submit after a repository failure can be retried.', async () => {
    const repository = new TripRepositoryTest();
    const realCreate = repository.create.bind(repository);
    let failNext = true;
    repository.create = async (input, ownerId) => {
      if (failNext) {
        failNext = false;
        throw new Error('disk full');
      }
      return realCreate(input, ownerId);
    };
    const { result } = await renderHook(() => useNewTripViewModel(repository));
    await fillForm(result);

    await act(async () => {
      await result.current.handleSubmit();
    });
    expect(result.current.error).toBe('disk full');
    expect(result.current.isSubmitting).toBe(false);

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(repository.lastInput.tripName).toBe('First trip');
  });
});
