import { loadPack, type LoadedPack } from '@kikicsoda/content';
import packSchema from '@packs/pack.schema.json';

// Every folder under packages/content/packs is picked up automatically:
// adding a new animal pack needs no code change here.
const manifests = import.meta.glob<unknown>('@packs/*/pack.json', { eager: true, import: 'default' });
const schemas = import.meta.glob<unknown>('@packs/*/schema.json', { eager: true, import: 'default' });
const entries = import.meta.glob<unknown>('@packs/*/entries/*.json', { eager: true, import: 'default' });
const images = import.meta.glob<string>('@packs/*/images/*', { eager: true, query: '?url', import: 'default' });

const folderOf = (path: string) => path.split('/').at(-2) as string; // .../<pack>/pack.json
const inFolder = (path: string, folder: string) => path.includes(`/${folder}/`);

function buildPacks(): { packs: LoadedPack[]; errors: string[] } {
  const packs: LoadedPack[] = [];
  const errors: string[] = [];
  for (const [manifestPath, manifest] of Object.entries(manifests)) {
    const folder = folderOf(manifestPath);
    const schemaPath = Object.keys(schemas).find((p) => inFolder(p, folder));
    try {
      packs.push(
        loadPack({
          packSchema,
          manifest,
          entrySchema: schemaPath ? schemas[schemaPath] : {},
          entries: Object.entries(entries)
            .filter(([p]) => inFolder(p, folder))
            .map(([, v]) => v),
          resolveAsset: (file) => {
            const key = Object.keys(images).find((p) => p.endsWith(`/${folder}/${file}`));
            return key ? images[key] : undefined;
          },
        }),
      );
    } catch (e) {
      console.error(e);
      errors.push(folder);
    }
  }
  return { packs, errors };
}

export const { packs, errors: packErrors } = buildPacks();
export const findPack = (id: string | null) => packs.find((p) => p.manifest.id === id) ?? null;
