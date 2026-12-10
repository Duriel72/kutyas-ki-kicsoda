import Ajv, { type ErrorObject } from 'ajv';
import type { LoadedPack, PackEntry, PackManifest, RawPack } from './types';

export class PackValidationError extends Error {
  constructor(
    public readonly packId: string,
    public readonly issues: string[],
  ) {
    super(`Pack "${packId}" is invalid:\n- ${issues.join('\n- ')}`);
    this.name = 'PackValidationError';
  }
}

const fmt = (where: string, errors: ErrorObject[] | null | undefined) =>
  (errors ?? []).map((e) => `${where}${e.instancePath || '/'} ${e.message ?? 'invalid'}`);

/**
 * Validates a content pack against its JSON schemas and cross-checks it
 * (manifest entry list vs. entry files, fact fields, image files).
 * Throws PackValidationError listing every problem found.
 */
export function loadPack(raw: RawPack): LoadedPack {
  const ajv = new Ajv({ allErrors: true, strict: false });
  const issues: string[] = [];

  const checkManifest = ajv.compile<PackManifest>(raw.packSchema as object);
  if (!checkManifest(raw.manifest)) {
    const id = (raw.manifest as { id?: unknown })?.id;
    throw new PackValidationError(typeof id === 'string' ? id : '?', fmt('pack.json', checkManifest.errors));
  }
  const manifest = raw.manifest;
  const checkEntry = ajv.compile<PackEntry>(raw.entrySchema as object);

  const byId = new Map<string, PackEntry>();
  const imageUrls = new Map<string, string>();
  for (const value of raw.entries) {
    const label = `entry ${(value as { id?: unknown })?.id ?? '?'}`;
    if (!checkEntry(value)) {
      issues.push(...fmt(label, checkEntry.errors));
      continue;
    }
    if (byId.has(value.id)) issues.push(`${label}: duplicate id`);
    byId.set(value.id, value);
    for (const field of manifest.factFields) {
      const fact = value.facts[field.key];
      if (fact === undefined) issues.push(`${label}: missing fact "${field.key}"`);
      else if (field.type === 'list' && !Array.isArray(fact)) issues.push(`${label}: fact "${field.key}" must be a list`);
      else if (field.type === 'text' && typeof fact !== 'string') issues.push(`${label}: fact "${field.key}" must be text`);
    }
    const url = raw.resolveAsset(value.image.file);
    if (url === undefined) issues.push(`${label}: image file not found: ${value.image.file}`);
    else imageUrls.set(value.id, url);
  }

  for (const id of manifest.entries) if (!byId.has(id)) issues.push(`pack.json lists "${id}" but there is no valid entry file`);
  for (const id of byId.keys()) if (!manifest.entries.includes(id)) issues.push(`entry ${id} is not listed in pack.json`);

  if (issues.length) throw new PackValidationError(manifest.id, issues);
  const entries = manifest.entries.map((id) => byId.get(id) as PackEntry);
  return { manifest, entries, byId, imageUrls };
}
