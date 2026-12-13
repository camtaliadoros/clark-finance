// Runs before `next build` (and `next dev`). Downloads each service and article
// hero image from WordPress, resizes it to a few standard widths and writes the
// results to public/heroes/ as static files, plus a manifest the HeroBackground
// component reads.
//
// Static files are served straight from Netlify's edge, so hero images load
// fast on the first visit instead of waiting for an on-demand resize. Images
// added after a deploy aren't baked yet; HeroBackground falls back to the
// resizing proxy for those until the next deploy.
//
// Never fails the build: on any error it writes an empty manifest.

import { mkdir, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const OUT_DIR = 'public/heroes';
const MANIFEST = 'src/generated/hero-images.json';
const WIDTHS = [640, 828, 1080, 1280, 1920, 2560];
const QUALITY = 72;

const { WP_ROUTE, WP_CREDENTIALS } = process.env;
const authHeaders = { Authorization: `Basic ${btoa(`${WP_CREDENTIALS}`)}` };

const wpGet = async (path) => {
  const res = await fetch(`${WP_ROUTE}${path}`, { headers: authHeaders });
  if (!res.ok) throw new Error(`WordPress request failed (${res.status}): ${path}`);
  return res.json();
};

// One section failing (e.g. no case studies) shouldn't drop the others
const heroIds = async (path, field) => {
  try {
    const items = await wpGet(`${path}${path.includes('?') ? '&' : '?'}per_page=100&_fields=acf`);
    return items.map((item) => item.acf?.[field]).filter((id) => Number.isInteger(id) && id > 0);
  } catch (error) {
    console.warn(`bake-hero-images: skipped ${path} (${error.message})`);
    return [];
  }
};

const bake = async (id) => {
  const { source_url } = await wpGet(`/media/${id}?_fields=source_url`);
  const res = await fetch(source_url, { headers: authHeaders });
  if (!res.ok) throw new Error(`download failed (${res.status})`);
  const input = Buffer.from(await res.arrayBuffer());

  const { width: sourceWidth } = await sharp(input).metadata();
  const widths = WIDTHS.filter((w) => w < sourceWidth);
  widths.push(Math.min(sourceWidth, WIDTHS.at(-1)));

  for (const width of new Set(widths)) {
    await sharp(input)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(`${OUT_DIR}/${id}-${width}.webp`);
  }
  return [...new Set(widths)].sort((a, b) => a - b);
};

const main = async () => {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir('src/generated', { recursive: true });

  const manifest = {};
  try {
    if (!WP_ROUTE || !WP_CREDENTIALS) throw new Error('WP_ROUTE / WP_CREDENTIALS not set');

    const ids = new Set([
      ...(await heroIds('/pages?parent=249', 'page_title_background_image')),
      ...(await heroIds('/article', 'featured_image')),
      ...(await heroIds('/case-study', 'featured_image')),
    ]);

    for (const id of ids) {
      try {
        manifest[id] = await bake(id);
      } catch (error) {
        console.warn(`bake-hero-images: image ${id} skipped (${error.message})`);
      }
    }
    console.log(`bake-hero-images: baked ${Object.keys(manifest).length}/${ids.size} hero images`);
  } catch (error) {
    console.warn(`bake-hero-images: skipped (${error.message}); heroes will use the image proxy`);
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
};

await main();
