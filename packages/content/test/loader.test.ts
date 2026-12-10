import { describe, expect, it } from 'vitest';
import { loadPack, PackValidationError, type RawPack } from '../src';
import { packsDir } from './disk';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const packSchema = JSON.parse(readFileSync(join(packsDir, 'pack.schema.json'), 'utf8'));

// Sample pack with a minimal entry schema, independent of the dog data.
const entrySchema = {
  type: 'object',
  required: ['id', 'name', 'image', 'facts'],
  properties: {
    id: { type: 'string' },
    name: { type: 'object', required: ['hu'] },
    image: { type: 'object', required: ['file', 'author', 'license', 'licenseUrl', 'sourceUrl'] },
    facts: { type: 'object' },
  },
};
const entry = (id: string, facts: Record<string, unknown> = { color: 'piros', tags: ['a'] }) => ({
  id,
  name: { hu: id.toUpperCase() },
  image: { file: `images/${id}.jpg`, author: 'X', license: 'CC0', licenseUrl: 'https://x', sourceUrl: 'https://x' },
  facts,
});
const sample = (over: Partial<RawPack> = {}): RawPack => ({
  packSchema,
  entrySchema,
  manifest: {
    id: 'sample',
    schemaVersion: 1,
    title: { hu: 'Minta' },
    entries: ['a', 'b'],
    factFields: [
      { key: 'color', label: { hu: 'Szín' }, type: 'text' },
      { key: 'tags', label: { hu: 'Címkék' }, type: 'list' },
    ],
  },
  entries: [entry('b'), entry('a')],
  resolveAsset: (p) => `/assets/${p}`,
  ...over,
});

const issuesOf = (raw: RawPack) => {
  try {
    loadPack(raw);
  } catch (e) {
    if (e instanceof PackValidationError) return e.issues;
    throw e;
  }
  return [];
};

describe('loadPack', () => {
  it('loads a valid pack in manifest order and resolves images', () => {
    const p = loadPack(sample());
    expect(p.entries.map((e) => e.id)).toEqual(['a', 'b']);
    expect(p.imageUrls.get('a')).toBe('/assets/images/a.jpg');
    expect(p.byId.get('b')?.name.hu).toBe('B');
  });

  it('rejects an invalid manifest', () => {
    expect(issuesOf(sample({ manifest: { id: 'x' } })).join()).toMatch(/pack.json/);
  });

  it('reports missing entries, unlisted entries and missing images', () => {
    const issues = issuesOf(
      sample({ entries: [entry('a'), entry('c')], resolveAsset: (p) => (p.includes('c') ? undefined : p) }),
    );
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/lists "b"/),
        expect.stringMatching(/entry c is not listed/),
        expect.stringMatching(/image file not found: images\/c.jpg/),
      ]),
    );
  });

  it('checks fact fields declared in the manifest', () => {
    const issues = issuesOf(sample({ entries: [entry('a', { color: ['x'] }), entry('b', { color: 'x', tags: 'y' })] }));
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/a: missing fact "tags"/),
        expect.stringMatching(/a: fact "color" must be text/),
        expect.stringMatching(/b: fact "tags" must be a list/),
      ]),
    );
  });

  it('reports entries that break the entry schema', () => {
    expect(issuesOf(sample({ entries: [entry('a'), { id: 'b' }] })).join()).toMatch(/entry b/);
  });
});
