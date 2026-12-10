/** Localized string: Hungarian is required, other languages are optional. */
export type LocalizedText = { hu: string } & Record<string, string>;

export interface FactField {
  key: string;
  label: LocalizedText;
  /** "text" renders a sentence, "list" renders a list of short items. */
  type: 'text' | 'list';
}

export interface PackManifest {
  id: string;
  schemaVersion: 1;
  title: LocalizedText;
  description?: LocalizedText;
  emoji?: string;
  /** Entry ids in display order; every id needs entries/<id>.json. */
  entries: string[];
  factFields: FactField[];
}

export interface ImageCredit {
  /** Path inside the pack folder, e.g. images/puli.jpg */
  file: string;
  title?: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

export interface PackEntry {
  id: string;
  name: LocalizedText;
  image: ImageCredit;
  facts: Record<string, string | string[]>;
}

/** A pack after validation, ready for the UI. */
export interface LoadedPack {
  manifest: PackManifest;
  entries: PackEntry[];
  byId: ReadonlyMap<string, PackEntry>;
  /** Resolved URL of each entry's image (key: entry id). */
  imageUrls: ReadonlyMap<string, string>;
}

export interface RawPack {
  /** Shared manifest schema (packs/pack.schema.json). */
  packSchema: unknown;
  /** Contents of <pack>/pack.json */
  manifest: unknown;
  /** Contents of <pack>/schema.json (schema of one entry). */
  entrySchema: unknown;
  /** Contents of every <pack>/entries/*.json */
  entries: unknown[];
  /**
   * Maps a pack-relative asset path (images/x.jpg) to a URL. Return undefined
   * if the file does not exist, which is reported as a validation error.
   */
  resolveAsset: (path: string) => string | undefined;
}
