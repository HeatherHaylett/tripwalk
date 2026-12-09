import type { ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { APP_FONTS } from './fonts';

/**
 * Renders nothing until the app fonts are loaded, so no screen ever paints in
 * a fallback font. If loading fails, children render anyway (system fonts)
 * instead of leaving the app blank.
 */
export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(APP_FONTS);
  if (!loaded && !error) return null;
  return <>{children}</>;
}
