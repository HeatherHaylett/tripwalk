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
