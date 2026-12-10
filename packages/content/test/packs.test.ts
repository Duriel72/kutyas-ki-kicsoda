import { describe, expect, it } from 'vitest';
import { loadPack } from '../src';
import { listPacks, readPackFromDisk } from './disk';

// Validates every real pack in packs/ (schema, cross references, image files).
describe.each(listPacks())('pack %s', (packId) => {
  it('is valid', () => {
    const pack = loadPack(readPackFromDisk(packId));
    expect(pack.manifest.id).toBe(packId);
    expect(pack.entries.length).toBeGreaterThanOrEqual(2);
  });
});

describe('dogs pack', () => {
  it('has 24 breeds, each with a photo credit', () => {
    const pack = loadPack(readPackFromDisk('dogs'));
    expect(pack.entries).toHaveLength(24);
    for (const e of pack.entries) expect(e.image.license.length).toBeGreaterThan(0);
  });
});
