// Generates lightweight 800px JPEG thumbnails for all static projects that have
// local images in client/public/images, saving them under client/public/images/projects/.
//
// Usage (from client/): node scripts/generate-project-thumbs.mjs
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects } from '../src/data.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const THUMBS_DIR = path.join(PUBLIC_DIR, 'images', 'projects');

await mkdir(THUMBS_DIR, { recursive: true });

let generated = 0;
let skipped = 0;

for (const project of projects) {
  const image = project.image || '';
  if (!image.startsWith('/images/') || image === '/images/project-placeholder.png') {
    skipped += 1;
    continue;
  }

  const srcPath = path.join(PUBLIC_DIR, image.replace(/^\/+/, ''));
  const outPath = path.join(THUMBS_DIR, `thumb-${project.id}.jpg`);

  try {
    const buf = await readFile(srcPath);
    const out = await sharp(buf, { failOn: 'none' })
      .rotate()
      .resize({ width: 800, withoutEnlargement: true })
      .jpeg({ quality: 76, mozjpeg: true })
      .toBuffer();

    await writeFile(outPath, out);
    generated += 1;
    console.log(`thumb-${project.id}.jpg: ${(out.length / 1024).toFixed(1)} KB (from ${image})`);
  } catch (err) {
    console.warn(`SKIP thumb-${project.id}.jpg (${image}): ${err.message}`);
    skipped += 1;
  }
}

console.log(`\nGenerated ${generated} thumbnail(s), skipped ${skipped}.`);
