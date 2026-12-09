import { useEffect, useRef, useState } from 'react';
import { TripRepository } from '@/domain/usecases/TripRepository';
import { updateTrip } from '@/domain/usecases/updateTrip';

const NOT_FOUND_MESSAGE = 'Trip not found. It may have been deleted.';
const LOAD_FAILED_MESSAGE = 'Could not load this trip.';

export function useEditTripViewModel(
  repository: TripRepository,
  tripId: string,
  onSaved?: () => void,
) {
  const [tripName, setTripName] = useState('');
  const [destination, setDestination] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The ref is the real guard against a double tap; state only mirrors it.
  const submittingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setLoadFailed(false);
    setError('');
    repository
      .getById(tripId)
      .then((trip) => {
        if (cancelled) return;
        if (!trip) {
          setNotFound(true);
          setError(NOT_FOUND_MESSAGE);
        } else {
          setTripName(trip.tripName);
          setDestination(trip.destination);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Loading trip failed', err);
        setLoadFailed(true);
        setError(LOAD_FAILED_MESSAGE);
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repository, tripId]);

  async function handleSubmit() {
    // Nothing loaded means nothing to save: not found, failed load, or still loading.
    if (isLoading || notFound || loadFailed) return;
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError('');
    try {
      await updateTrip(repository, tripId, { tripName, destination });
    } catch (err: any) {
      // Only a failure unlocks the form; after success the screen is dismissing.
      submittingRef.current = false;
      setIsSubmitting(false);
      setError(err?.message ?? 'Could not save the trip.');
      console.error('Update trip failed', err);
      return;
    }
    // Outside the try: a failing callback is not a failed save.
    onSaved?.();
  }

  return {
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
  };
}
