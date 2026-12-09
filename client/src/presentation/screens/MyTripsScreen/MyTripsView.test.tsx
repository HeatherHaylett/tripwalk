import { fireEvent, render, screen } from '@testing-library/react-native';
import { Trip } from '@/domain/entities/Trip';
import { MyTripsView } from './MyTripsView';

const EMPTY_MESSAGE = "You don't have any trips yet.";
const LOADING_LABEL = 'Loading trips';
const noop = () => {};

function makeTrip(overrides: Partial<Trip>): Trip {
  return {
    tripId: 'trip-1',
    ownerId: 'owner-a',
    tripName: 'First Trip',
    destination: 'Tokyo',
    isPublic: false,
    clientCreatedAt: 0,
    serverCreatedAt: null,
    syncStatus: 'pending',
    ...overrides,
  };
}

test('renders each trip name and destination', async () => {
  const trips = [
    makeTrip({ tripId: 'trip-1', tripName: 'First Trip', destination: 'Tokyo' }),
    makeTrip({ tripId: 'trip-2', tripName: 'Second Trip', destination: 'Rome' }),
  ];

  await render(<MyTripsView trips={trips} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />);

  expect(screen.getByText('First Trip')).toBeTruthy();
  expect(screen.getByText('Tokyo')).toBeTruthy();
  expect(screen.getByText('Second Trip')).toBeTruthy();
  expect(screen.getByText('Rome')).toBeTruthy();
});

test('renders the error message when there is one', async () => {
  await render(
    <MyTripsView trips={[]} error="No user is set." loading={false} onAddTrip={noop} onEditTrip={noop} />,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('No user is set.');
});

test('renders no error element when there is no error', async () => {
  await render(<MyTripsView trips={[]} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />);

  // Any error message is rendered as an alert, so its absence rules out every
  // message, not just one particular string.
  expect(screen.queryByRole('alert')).toBeNull();
});

describe('add trip button', () => {
  test('shows an Add trip button', async () => {
    await render(
      <MyTripsView trips={[]} error="" loading={false} onAddTrip={jest.fn()} onEditTrip={noop} />,
    );

    expect(screen.getByRole('button', { name: 'Add trip' })).toBeTruthy();
  });

  test('pressing it calls onAddTrip', async () => {
    const onAddTrip = jest.fn();
    await render(
      <MyTripsView trips={[]} error="" loading={false} onAddTrip={onAddTrip} onEditTrip={noop} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Add trip' }));

    expect(onAddTrip).toHaveBeenCalledTimes(1);
  });

  test('is still shown while loading and when there is an error', async () => {
    await render(
      <MyTripsView trips={[]} error="Oops" loading={true} onAddTrip={jest.fn()} onEditTrip={noop} />,
    );

    expect(screen.getByRole('button', { name: 'Add trip' })).toBeTruthy();
  });
});

describe('loading state', () => {
  test('shows a loading indicator while loading', async () => {
    await render(<MyTripsView trips={[]} error="" loading={true} onAddTrip={noop} onEditTrip={noop} />);

    expect(screen.getByRole('progressbar', { name: LOADING_LABEL })).toBeTruthy();
  });

  test('does not show a loading indicator once loaded', async () => {
    await render(<MyTripsView trips={[]} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />);

    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});

describe('empty state', () => {
  test('shows the empty message when loaded with no trips and no error', async () => {
    await render(<MyTripsView trips={[]} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />);

    expect(screen.getByText(EMPTY_MESSAGE)).toBeTruthy();
  });

  test('does not show the empty message while loading', async () => {
    await render(<MyTripsView trips={[]} error="" loading={true} onAddTrip={noop} onEditTrip={noop} />);

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  test('does not show the empty message when there is an error', async () => {
    await render(
      <MyTripsView
        trips={[]}
        error="Could not load your trips."
        loading={false}
        onAddTrip={noop} onEditTrip={noop}
      />,
    );

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });

  test('does not show the empty message when there are trips', async () => {
    await render(
      <MyTripsView trips={[makeTrip({})]} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />,
    );

    expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
  });
});

describe('edit trip button', () => {
  test('each trip row has an Edit button labelled with the trip name', async () => {
    const trips = [
      makeTrip({ tripId: 'trip-1', tripName: 'First Trip' }),
      makeTrip({ tripId: 'trip-2', tripName: 'Second Trip' }),
    ];
    await render(
      <MyTripsView trips={trips} error="" loading={false} onAddTrip={noop} onEditTrip={noop} />,
    );

    expect(screen.getByRole('button', { name: 'Edit First Trip' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit Second Trip' })).toBeTruthy();
  });

  test('pressing it calls onEditTrip with that trip id', async () => {
    const onEditTrip = jest.fn();
    const trips = [
      makeTrip({ tripId: 'trip-1', tripName: 'First Trip' }),
      makeTrip({ tripId: 'trip-2', tripName: 'Second Trip' }),
    ];
    await render(
      <MyTripsView trips={trips} error="" loading={false} onAddTrip={noop} onEditTrip={onEditTrip} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Edit Second Trip' }));

    expect(onEditTrip).toHaveBeenCalledTimes(1);
    expect(onEditTrip).toHaveBeenCalledWith('trip-2');
  });
});
