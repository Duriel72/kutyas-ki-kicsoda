import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RawPack } from '../src';

export const packsDir = join(import.meta.dirname, '..', 'packs');
const read = (p: string): unknown => JSON.parse(readFileSync(p, 'utf8'));

/** Reads one pack folder from disk into the loader's input shape. */
export function readPackFromDisk(packId: string): RawPack {
  const dir = join(packsDir, packId);
  const entryDir = join(dir, 'entries');
  return {
    packSchema: read(join(packsDir, 'pack.schema.json')),
    manifest: read(join(dir, 'pack.json')),
    entrySchema: read(join(dir, 'schema.json')),
    entries: readdirSync(entryDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => read(join(entryDir, f))),
    resolveAsset: (p) => (existsSync(join(dir, p)) ? `/${packId}/${p}` : undefined),
  };
}

export const listPacks = () =>
  readdirSync(packsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
