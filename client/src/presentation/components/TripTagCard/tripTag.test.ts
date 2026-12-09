import { cityCode, claimNumber, dashedClaimNumber, colorwayIndex } from './tripTag';

describe('cityCode', () => {
  it('uses the first letter plus following consonants', () => {
    expect(cityCode('Paris')).toBe('PRS');
    expect(cityCode('Tokyo')).toBe('TKY');
  });

  it('only looks at the part before the first comma', () => {
    expect(cityCode('Lisbon, Portugal')).toBe('LSB');
  });

  it('joins multi-word names', () => {
    expect(cityCode('New York')).toBe('NWY');
  });

  it('is uppercase regardless of input case', () => {
    expect(cityCode('paris')).toBe('PRS');
  });

  it('ignores non-letter characters', () => {
    expect(cityCode('St. John\'s 2')).toBe('STJ');
  });

  it('folds accented letters to their plain counterparts', () => {
    expect(cityCode('Åre')).toBe('ARE');
    expect(cityCode('Évora')).toBe('EVR');
    expect(cityCode('São Paulo')).toBe('SPL');
    expect(cityCode('Zürich')).toBe('ZRC');
    expect(cityCode('àèìòù')).toBe('AEI');
  });

  it('backfills with dropped vowels when too few consonants', () => {
    expect(cityCode('Rome')).toBe('RMO');
    expect(cityCode('Aoi')).toBe('AOI');
  });

  it('pads short names to 3 characters', () => {
    expect(cityCode('Ob')).toBe('OBX');
    expect(cityCode('X')).toBe('XXX');
  });

  it('returns --- for empty or letterless input', () => {
    expect(cityCode('')).toBe('---');
    expect(cityCode('123, !!')).toBe('---');
    expect(cityCode(', Spain')).toBe('---');
  });

  it('always returns exactly 3 characters for non-empty letter input', () => {
    for (const d of ['A', 'Ab', 'Abc', 'Reykjavik', 'Llanfairpwllgwyngyll']) {
      expect(cityCode(d)).toHaveLength(3);
    }
  });
});

describe('claimNumber', () => {
  const id = '3f2b8c1e-9a4d-4e57-b6a1-0c7d2e9f4a10';

  it('is a 6-digit zero-padded string', () => {
    expect(claimNumber(id)).toMatch(/^\d{6}$/);
  });

  it('is deterministic for the same tripId', () => {
    expect(claimNumber(id)).toBe(claimNumber(id));
  });

  it('differs for different tripIds', () => {
    expect(claimNumber(id)).not.toBe(claimNumber('a1b2c3d4-0000-4000-8000-000000000001'));
  });

  it('keeps a pinned value for a known id (changing the hash changes every claim number)', () => {
    expect(claimNumber(id)).toBe('813036');
    expect(dashedClaimNumber(id)).toBe('81-30-36');
  });

  it('is always 6 digits across many ids', () => {
    for (let i = 0; i < 200; i++) {
      expect(claimNumber(`id-${i}`)).toMatch(/^\d{6}$/);
    }
  });
});

describe('dashedClaimNumber', () => {
  it('is the same value as claimNumber, grouped in pairs', () => {
    const id = '3f2b8c1e-9a4d-4e57-b6a1-0c7d2e9f4a10';
    expect(dashedClaimNumber(id)).toMatch(/^\d{2}-\d{2}-\d{2}$/);
    expect(dashedClaimNumber(id).replace(/-/g, '')).toBe(claimNumber(id));
  });
});

describe('colorwayIndex', () => {
  const id = '3f2b8c1e-9a4d-4e57-b6a1-0c7d2e9f4a10';

  it('is deterministic for the same tripId', () => {
    expect(colorwayIndex(id, 4)).toBe(colorwayIndex(id, 4));
  });

  it('keeps a pinned value for a known id (changing the hash recolors every trip)', () => {
    expect(colorwayIndex(id, 4)).toBe(2);
  });

  it('throws for a count that is not a positive integer', () => {
    expect(() => colorwayIndex(id, 0)).toThrow(RangeError);
    expect(() => colorwayIndex(id, -1)).toThrow(RangeError);
    expect(() => colorwayIndex(id, 1.5)).toThrow(RangeError);
    expect(() => colorwayIndex(id, NaN)).toThrow(RangeError);
  });

  it('stays within [0, count)', () => {
    for (let i = 0; i < 200; i++) {
      const idx = colorwayIndex(`id-${i}`, 4);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(4);
    }
  });

  it('uses more than one colorway across ids', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) seen.add(colorwayIndex(`id-${i}`, 4));
    expect(seen.size).toBeGreaterThan(1);
  });
});
