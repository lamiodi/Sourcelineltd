// One-off/periodic image optimizer for client/public/images.
// Recompresses oversized raster images in place (same filename, so no code
// references change). Originals are recoverable from git history.
//
// Usage (from client/):  npm run compress-images
// Env overrides: MIN_KB (default 250), MAX_WIDTH (default 2560), QUALITY (default 80)
import sharp from 'sharp';
import { readdir, stat, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGES_DIR = fileURLToPath(new URL('../public/images', import.meta.url));
const MIN_BYTES = (Number(process.env.MIN_KB) || 250) * 1024;
const MAX_WIDTH = Number(process.env.MAX_WIDTH) || 2560;
const QUALITY = Number(process.env.QUALITY) || 80;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

const human = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

const files = await walk(IMAGES_DIR);
let totalBefore = 0;
let totalAfter = 0;
let touched = 0;
let skipped = 0;

for (const file of files) {
  const ext = path.extname(file).toLowerCase();
  if (!['.jpg', '.jpeg', '.png'].includes(ext)) continue;

  const size = (await stat(file)).size;
  if (size <= MIN_BYTES) continue;

  try {
    const buf = await readFile(file);
    let img = sharp(buf, { failOn: 'none' }).rotate(); // auto-orient via EXIF
    const meta = await img.metadata();
    if (meta.width > MAX_WIDTH) img = img.resize({ width: MAX_WIDTH });

    const out = ext === '.png'
      ? await img.png({ compressionLevel: 9, palette: true, quality: QUALITY }).toBuffer()
      : await img.jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();

    if (out.length >= size) {
      skipped += 1;
      continue;
    }

    await writeFile(file, out);
    touched += 1;
    totalBefore += size;
    totalAfter += out.length;
    const note = meta.width > MAX_WIDTH ? ` (resized ${meta.width}→${MAX_WIDTH}px)` : '';
    console.log(`${path.relative(IMAGES_DIR, file)}: ${human(size)} → ${human(out.length)}${note}`);
  } catch (err) {
    console.warn(`SKIP (decode error) ${file}: ${err.message}`);
  }
}

console.log(`\n${touched} file(s) compressed: ${human(totalBefore)} → ${human(totalAfter)} (saved ${human(totalBefore - totalAfter)}), ${skipped} already optimal.`);
