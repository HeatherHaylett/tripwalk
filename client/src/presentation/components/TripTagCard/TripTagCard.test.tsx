import { fireEvent, render, screen } from '@testing-library/react-native';
import { TripTagCard } from './TripTagCard';
import { claimNumber, cityCode } from './tripTag';

const TRIP_ID = 'a1b2c3d4-0000-4000-8000-000000000001';

function renderCard(props: Partial<React.ComponentProps<typeof TripTagCard>> = {}) {
  return render(
    <TripTagCard tripId={TRIP_ID} tripName="Summer in Lisbon" destination="Lisbon, Portugal" {...props} />,
  );
}

describe('TripTagCard', () => {
  it('is announced as one element naming the trip and destination', async () => {
    await renderCard();
    expect(screen.getByLabelText('Trip for Summer in Lisbon to Lisbon, Portugal')).toBeTruthy();
  });

  it('shows the trip name, upper-cased', async () => {
    await renderCard();
    expect(screen.getByText('SUMMER IN LISBON')).toBeTruthy();
  });

  it('shows the destination, upper-cased', async () => {
    await renderCard();
    expect(screen.getByText('LISBON, PORTUGAL')).toBeTruthy();
  });

  it('shows the city code derived from the destination', async () => {
    await renderCard();
    expect(screen.getByText(cityCode('Lisbon, Portugal'))).toBeTruthy();
  });

  it('shows the claim number derived from the trip id, so renaming does not change it', async () => {
    await renderCard();
    const expected = claimNumber(TRIP_ID);
    expect(screen.getByText(expected)).toBeTruthy();
    await screen.rerender(
      <TripTagCard tripId={TRIP_ID} tripName="Renamed trip" destination="Lisbon, Portugal" />,
    );
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it('keeps the hardcoded revision label', async () => {
    await renderCard();
    expect(screen.getByText('REV. 12/26')).toBeTruthy();
  });

  it('limits a long trip name and a long destination to two lines', async () => {
    const longName = 'The Extremely Long Name of a Trip That Keeps Going and Going';
    const longDestination = 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales';
    await renderCard({ tripName: longName, destination: longDestination });
    expect(screen.getByText(longName.toUpperCase()).props.numberOfLines).toBe(2);
    expect(screen.getByText(longDestination.toUpperCase()).props.numberOfLines).toBe(2);
  });

  it('renders the same card after it has been laid out', async () => {
    await renderCard();
    fireEvent(screen.getByLabelText('Trip for Summer in Lisbon to Lisbon, Portugal'), 'layout', {
      nativeEvent: { layout: { width: 150, height: 340, x: 0, y: 0 } },
    });
    expect(screen.getByText('SUMMER IN LISBON')).toBeTruthy();
  });
});
