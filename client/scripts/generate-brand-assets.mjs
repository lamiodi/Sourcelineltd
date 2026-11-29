// One-off/periodic brand asset generator: manifest icons (192/512),
// apple-touch icon (180), and favicon.ico (16/32/48 wrapped PNGs).
// The social-share OG cards are built by scripts/build-share-images.mjs.
// Run from client/:  npm run generate-brand-assets
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const LOGO = path.join(PUBLIC_DIR, 'images/companylogo.jpeg');

// ── square icons ───────────────────────────────────────────────────────────
async function generateIcons() {
  for (const size of [192, 512, 180]) {
    await sharp(LOGO)
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .png()
      .toFile(path.join(PUBLIC_DIR, `images/icon-${size}.png`));
    console.log(`images/icon-${size}.png written`);
  }
}

// ── favicon.ico (PNG entries wrapped in an ICO container) ─────────────────
async function generateFavicon() {
  const sizes = [16, 32, 48];
  const pngs = await Promise.all(
    sizes.map(s => sharp(LOGO).resize(s, s, { fit: 'cover', position: 'centre' }).png().toBuffer())
  );

  // ICO format: 6-byte header + 16-byte directory entry per image + image data
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);      // reserved
  header.writeUInt16LE(1, 2);      // type: icon
  header.writeUInt16LE(sizes.length, 4);

  const entries = Buffer.alloc(16 * sizes.length);
  let offset = 6 + 16 * sizes.length;
  pngs.forEach((buf, i) => {
    const s = sizes[i];
    entries.writeUInt8(s === 256 ? 0 : s, i * 16 + 0);  // width
    entries.writeUInt8(s === 256 ? 0 : s, i * 16 + 1);  // height
    entries.writeUInt8(0, i * 16 + 2);                  // palette
    entries.writeUInt8(0, i * 16 + 3);                  // reserved
    entries.writeUInt16LE(1, i * 16 + 4);               // color planes
    entries.writeUInt16LE(32, i * 16 + 6);              // bits per pixel
    entries.writeUInt32LE(buf.length, i * 16 + 8);      // data size
    entries.writeUInt32LE(offset, i * 16 + 12);         // data offset
    offset += buf.length;
  });

  await writeFile(path.join(PUBLIC_DIR, 'favicon.ico'), Buffer.concat([header, entries, ...pngs]));
  console.log('favicon.ico (16/32/48) written');
}

await generateIcons();
await generateFavicon();
