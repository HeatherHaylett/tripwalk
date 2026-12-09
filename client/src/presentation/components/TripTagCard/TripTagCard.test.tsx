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

  it('draws the notched paper polygon only once the card has a width', async () => {
    await renderCard();
    expect(paperPath()).toBeUndefined();
    await layOut(150);
    expect(paperPath()?.props.d).toBe('M22 0 128 0 150 22 150 340 0 340 0 22z');
  });

  it('gives the same trip the same colorway every time', async () => {
    await renderCard();
    await layOut(150);
    const first = paperColor();
    await screen.unmount();
    await renderCard();
    await layOut(150);
    expect(paperColor()).toBe(first);
  });

  it('uses four different colorways across trips', async () => {
    // These ids map to colorway indexes 0-3 via colorwayIndex.
    const ids = ['trip-3', 'trip-0', 'trip-1', 'trip-2'];
    const colors = new Set<number>();
    for (const id of ids) {
      await renderCard({ tripId: id });
      await layOut(150);
      colors.add(paperColor());
      await screen.unmount();
    }
    expect(colors.size).toBe(4);
  });

  it('falls back to readable words in the label when the name or destination is empty', async () => {
    await renderCard({ tripName: '', destination: '' });
    expect(screen.getByLabelText('Trip for Untitled trip to unknown destination')).toBeTruthy();
  });
});

// react-native-svg renders the paper polygon as an RNSVGPath host node (decorative, so no
// accessible query exists); it only appears once the card has been given a width.
type HostNode = { type: string; props: Record<string, any>; children?: (HostNode | string)[] | null };

function paperPath(): HostNode | undefined {
  const find = (node: HostNode | string | null | undefined): HostNode | undefined => {
    if (!node || typeof node === 'string') return undefined;
    if (node.type === 'RNSVGPath') return node;
    for (const child of node.children ?? []) {
      const hit = find(child);
      if (hit) return hit;
    }
    return undefined;
  };
  return find(screen.toJSON() as HostNode | null);
}

function paperColor(): number {
  return paperPath()?.props.fill.payload;
}

function layOut(width: number) {
  return fireEvent(screen.getByLabelText(/^Trip for /), 'layout', {
    nativeEvent: { layout: { width, height: 340, x: 0, y: 0 } },
  });
}
