#!/usr/bin/env node
/**
 * Downloads free-license photos from Wikimedia Commons for a content pack and
 * writes the credit (author, license, source) into each entry's "image" field.
 *
 *   node scripts/fetch-images.mjs [packId] [--only id1,id2] [--force]
 *
 * Sources are listed in scripts/image-sources.json. Only files whose license
 * is CC0, Public Domain, CC BY or CC BY-SA are accepted.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const packId = args.find((a) => !a.startsWith('--')) ?? 'dogs';
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const force = args.includes('--force');
const WIDTH = 640;
const UA = 'kikicsoda-content-fetch/0.1 (open source board game)';

const sources = JSON.parse(readFileSync(join(root, 'scripts/image-sources.json'), 'utf8'))[packId];
const packDir = join(root, 'packs', packId);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch with polite retries on HTTP 429 (Wikimedia rate limits), honouring Retry-After. */
async function get(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status !== 429 || attempt >= 8) {
      if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
      return res;
    }
    const wait = Number(res.headers.get('retry-after') || 10) * 1000 + 1000;
    console.log(`  rate limited, waiting ${Math.round(wait / 1000)} s…`);
    await sleep(wait);
  }
}

const api = async (host, params) =>
  (await get(`https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params }))).json();
const stripHtml = (s = '') => s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const FREE = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;

async function leadImage(article) {
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'pageimages', piprop: 'name', titles: article, redirects: '1' });
  const name = j.query.pages[0]?.pageimage;
  if (!name) throw new Error(`no lead image for ${article}`);
  return `File:${name}`;
}

async function fileInfo(title) {
  const j = await api('commons.wikimedia.org', {
    action: 'query', prop: 'imageinfo', titles: title, iiprop: 'url|extmetadata', iiurlwidth: String(WIDTH),
  });
  const page = j.query.pages[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw new Error(`not on Commons: ${title}`);
  const m = info.extmetadata ?? {};
  return {
    thumb: info.thumburl,
    sourceUrl: info.descriptionurl,
    title: page.title.replace(/^File:/, ''),
    author: stripHtml(m.Artist?.value) || 'ismeretlen',
    license: stripHtml(m.LicenseShortName?.value),
    licenseUrl: m.LicenseUrl?.value || info.descriptionurl,
  };
}

let failed = 0;
for (const [id, src] of Object.entries(sources)) {
  if (only && !only.includes(id)) continue;
  const entryPath = join(packDir, 'entries', `${id}.json`);
  const entry = JSON.parse(readFileSync(entryPath, 'utf8'));
  if (entry.image && existsSync(join(packDir, entry.image.file)) && !force) { console.log(`skip ${id}`); continue; }
  try {
    const title = src.commonsFile ? `File:${src.commonsFile.replace(/^File:/, '')}` : await leadImage(src.wikipedia);
    const info = await fileInfo(title);
    if (!FREE.test(info.license)) throw new Error(`license not accepted: "${info.license}" (${title})`);
    const ext = /\.png$/i.test(info.thumb) ? 'png' : /\.webp$/i.test(info.thumb) ? 'webp' : 'jpg';
    const file = `images/${id}.${ext}`;
    const img = await get(info.thumb);
    writeFileSync(join(packDir, file), Buffer.from(await img.arrayBuffer()));
    entry.image = { file, title: info.title, author: info.author, license: info.license, licenseUrl: info.licenseUrl, sourceUrl: info.sourceUrl };
    const { id: _id, name, image, facts, ...rest } = entry;
    writeFileSync(entryPath, JSON.stringify({ id, name, image, facts, ...rest }, null, 2) + '\n');
    console.log(`ok   ${id}: ${info.title} — ${info.author} (${info.license})`);
  } catch (e) {
    failed++;
    console.error(`FAIL ${id}: ${e.message}`);
  }
  await sleep(1500);
}
process.exit(failed ? 1 : 0);
