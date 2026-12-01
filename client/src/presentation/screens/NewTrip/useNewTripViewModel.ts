import { useRef, useState } from 'react';
import { useSessionStore } from '@/core/session/sessionStore';
import { TripRepository } from '@/domain/usecases/TripRepository';
import { createTrip } from '@/domain/usecases/createTrip';
import { NewTripInput } from '@/domain/entities/Trip';

export function useNewTripViewModel(
  repository: TripRepository,
  onCreated?: () => void,
) {
  const [tripName, setTripName] = useState('');
  const [destination, setDestination] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The ref is the real guard: state updates are asynchronous, so two taps in
  // the same tick would both see isSubmitting === false. The state only
  // mirrors it for the screen to disable the button.
  const submittingRef = useRef(false);

  const ownerId = useSessionStore.getState().userId;

  async function onSubmit() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    const tripInput: NewTripInput = {
      tripName,
      destination,
    };
    try {
      await createTrip(repository, tripInput, ownerId);
    } catch (error: any) {
      // Only a failure unlocks the form so the user can fix it and retry. After
      // success the screen is being dismissed, and staying locked stops a tap
      // during the dismiss animation from creating a second trip. Unlock first:
      // nothing below may throw before the form is usable again.
      submittingRef.current = false;
      setIsSubmitting(false);
      setError(error?.message ?? 'Could not create the trip.');
      console.error('Create trip failed', error);
      return;
    }
    // Outside the try: a failure in the callback (e.g. navigation) is not a
    // failed create, so it must not surface as a create error.
    onCreated?.();
  }

  return {
    tripName,
    setTripName,
    destination,
    setDestination,
    error,
    isSubmitting,
    handleSubmit: onSubmit,
  };
}
