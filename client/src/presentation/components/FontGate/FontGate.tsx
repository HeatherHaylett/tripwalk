import { useEffect, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { APP_FONTS } from './fonts';

/**
 * Renders nothing until the app fonts are loaded, so no screen ever paints in
 * a fallback font. If loading fails, children render anyway (system fonts)
 * instead of leaving the app blank (and logs a warning).
 */
export function FontGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts(APP_FONTS);
  useEffect(() => {
    if (error) console.warn('FontGate: font loading failed, using system fonts', error);
  }, [error]);
  if (!loaded && !error) return null;
  return <>{children}</>;
}
