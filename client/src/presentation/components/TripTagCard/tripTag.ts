const VOWELS = /[AEIOU]/;

/** Folds accented Latin letters to plain ones (à -> a, Å -> A). Non-Latin scripts are not handled. */
function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Three-letter airport-style code for a destination: first letter plus the
 * following consonants. Short results are backfilled with the dropped vowels,
 * then padded with X. Only the part before the first comma is used.
 */
export function cityCode(destination: string): string {
  const letters = stripAccents(destination.split(',')[0] ?? '').replace(/[^a-z]/gi, '').toUpperCase();
  if (!letters) return '---';
  const rest = [...letters.slice(1)];
  const consonants = rest.filter((ch) => !VOWELS.test(ch));
  const droppedVowels = rest.filter((ch) => VOWELS.test(ch));
  return (letters.charAt(0) + consonants.join('') + droppedVowels.join('')).padEnd(3, 'X').slice(0, 3);
}

/**
 * Stable 6-digit claim number derived from the trip's ID (a client-generated
 * UUID), so it does not change when the trip is renamed. Derived at render
 * time, never persisted. Decorative, not unique: only 10^6 values, so
 * collisions between trips are possible. Changing the hash changes every
 * existing claim number (pinned by a test).
 */
export function claimNumber(tripId: string): string {
  let h = 7;
  for (const ch of tripId) h = (h * 31 + ch.charCodeAt(0)) % 1000000;
  return String(h).padStart(6, '0');
}

/** The same claim number grouped in pairs, e.g. `04-21-77`. */
export function dashedClaimNumber(tripId: string): string {
  return claimNumber(tripId).replace(/(\d\d)(\d\d)(\d\d)/, '$1-$2-$3');
}

/**
 * Deterministic colorway index from the trip's ID, not its list position, so a
 * trip keeps its color when the list reorders or an item is deleted.
 * `count` must be a positive integer. Changing the hash recolors every trip
 * (pinned by a test).
 */
export function colorwayIndex(tripId: string, count: number): number {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`colorwayIndex: count must be a positive integer, got ${count}`);
  }
  let h = 5381;
  for (const ch of tripId) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h % count;
}
