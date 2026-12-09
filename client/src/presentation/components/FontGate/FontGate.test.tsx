import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useFonts } from 'expo-font';
import { FontGate } from './FontGate';
import { APP_FONTS } from './fonts';

// Font loading is native; mock only that, not the gate under test.
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: jest.fn(),
}));

const mockUseFonts = jest.mocked(useFonts);

function renderGate() {
  return render(
    <FontGate>
      <Text>child content</Text>
    </FontGate>,
  );
}

describe('FontGate', () => {
  it('renders nothing while fonts are loading', async () => {
    mockUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(screen.queryByText('child content')).toBeNull();
  });

  it('renders children once fonts are loaded', async () => {
    mockUseFonts.mockReturnValue([true, null]);
    await renderGate();
    expect(screen.getByText('child content')).toBeTruthy();
  });

  it('renders children if font loading fails, rather than blocking the app forever', async () => {
    mockUseFonts.mockReturnValue([false, new Error('font load failed')]);
    await renderGate();
    expect(screen.getByText('child content')).toBeTruthy();
  });

  it('asks for every font family the tag card needs', async () => {
    mockUseFonts.mockReturnValue([true, null]);
    await renderGate();
    expect(mockUseFonts).toHaveBeenCalledWith(APP_FONTS);
    expect(Object.keys(APP_FONTS)).toEqual(
      expect.arrayContaining([
        'Oswald_500Medium',
        'Oswald_600SemiBold',
        'Archivo_700Bold',
        'Archivo_800ExtraBold',
        'OldStandardTT_400Regular',
      ]),
    );
  });
});
