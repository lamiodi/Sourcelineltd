// Builds the social-share (Open Graph) cards and the optimised CEO portraits
// served from client/public. Output is committed, so this only needs re-running
// when the logo, the hero photo or the CEO photo changes.
//
// Usage (from client/):  npm run share-images
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const asset = (...p) => path.join(PUBLIC_DIR, ...p);

const NAVY = '#000440';
const ORANGE = '#FF6806';
const ORANGE_DARK = '#D95300';
const GREY = '#4B5563';
const FONT = "'Open Sans', 'Segoe UI', Arial, sans-serif";

const CEO_PHOTO = asset('images', '20260205_104427.jpg.jpeg');
const HERO_PHOTO = asset('images', 'dji_fly_20260128_125210_0_1769601130705_photo_low_quality.jpg.jpeg');
const LOGO = asset('images', 'companylogo.jpeg');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = (width, height, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const text = (x, y, str, { size, weight = 600, fill = NAVY, spacing = 0, opacity = 1 } = {}) =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" letter-spacing="${spacing}" opacity="${opacity}">${esc(str)}</text>`;

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

const outputs = [];
// toFile() resolves with image metadata only, so keep the path alongside it.
async function write(file, pipeline) {
  outputs.push({ file, ...(await pipeline.toFile(file)) });
}

// The logo file is a wordmark floating in a wide white margin (with a thin grey
// frame line on its outer pixels). Find the ink's bounding box from raw pixels
// and cut it out, so it can be placed at any size.
async function trimmedLogo() {
  const inset = 4;
  const { data, info } = await sharp(LOGO)
    .extract({ left: inset, top: inset, width: 1189 - 2 * inset, height: 1108 - 2 * inset })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let minX = info.width, minY = info.height, maxX = -1, maxY = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const i = (y * info.width + x) * info.channels;
      if (data[i] < 200 || data[i + 1] < 200 || data[i + 2] < 200) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new Error('Could not locate the wordmark in companylogo.jpeg');

  return sharp(LOGO)
    .extract({ left: inset + minX, top: inset + minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png()
    .toBuffer({ resolveWithObject: true })
    .then(({ data: buf, info: dims }) => ({ data: buf, width: dims.width, height: dims.height }));
}

// Scale a source image to fit inside a box and return a composite-ready layer.
async function containLayer(src, boxX, boxY, boxW, boxH) {
  const scale = Math.min(boxW / src.width, boxH / src.height);
  const w = Math.round(src.width * scale);
  const h = Math.round(src.height * scale);
  const input = await sharp(src.data).resize(w, h, { fit: 'fill' }).png().toBuffer();
  return { input, left: Math.round(boxX + (boxW - w) / 2), top: Math.round(boxY + (boxH - h) / 2) };
}

async function defaultCard(logo) {
  const W = 1200;
  const H = 630;
  const photoLeft = 580;

  const photo = await sharp(HERO_PHOTO)
    .extract({ left: 320, top: 60, width: 940, height: 660 })
    .resize(W - photoLeft, H, { fit: 'cover' })
    .modulate({ brightness: 0.8, saturation: 0.92 })
    .toBuffer();

  // Navy -> transparent wash so the photo melts into the panel instead of butting against it.
  const blend = svg(300, H,
    `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${NAVY}" stop-opacity="1"/><stop offset="1" stop-color="${NAVY}" stop-opacity="0"/></linearGradient></defs>
     <rect width="300" height="${H}" fill="url(#g)"/>`);

  const card = { x: 64, y: 98, w: 480, h: 196 };
  const wordmark = await containLayer(logo, card.x + 40, card.y + 30, card.w - 80, card.h - 60);

  const type = svg(W, H,
    text(card.x, 68, 'RC 1572232  ·  SURCON REGISTERED', { size: 22, weight: 700, fill: '#FFFFFF', spacing: 4, opacity: 0.72 })
    + `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" rx="28" fill="#FFFFFF"/>`
    + `<rect x="64" y="346" width="72" height="6" rx="3" fill="${ORANGE}"/>`
    + text(64, 414, 'Land Surveying', { size: 44, weight: 700, fill: '#FFFFFF' })
    + text(64, 468, '& Geoinformatics', { size: 44, weight: 700, fill: '#FFFFFF' })
    + text(64, 542, 'Lagos, Nigeria', { size: 28, weight: 600, fill: ORANGE }));

  await write(asset('og', 'sourceline-default.jpg'), sharp({ create: { width: W, height: H, channels: 3, background: NAVY } })
    .composite([
      { input: photo, left: photoLeft, top: 0 },
      { input: blend, left: photoLeft, top: 0 },
      { input: type, left: 0, top: 0 },
      wordmark,
    ])
    .jpeg({ quality: 84, mozjpeg: true }));
}

async function ceoCard(logo) {
  const W = 1200;
  const H = 630;
  const photoW = 470;

  // Upper-body crop: cap, controller in hand, torso to the waist.
  const photo = await sharp(CEO_PHOTO)
    .extract({ left: 330, top: 300, width: 1640, height: 2200 })
    .resize(photoW, H, { fit: 'cover' })
    .toBuffer();

  const x = 530;

  const chips = ['SURCON 4094', 'mnis · NIS', 'APPSN Lagos'];
  let chipX = x;
  const chipParts = chips.map((label) => {
    const w = Math.round(label.length * 12.6) + 44;
    const part = `<rect x="${chipX}" y="500" width="${w}" height="46" rx="23" fill="#FFF0E5" stroke="#FFD2B3"/>`
      + text(chipX + 22, 530, label, { size: 22, weight: 700 });
    chipX += w + 16;
    return part;
  });

  const type = svg(W, H,
    text(x, 250, 'Fajimi', { size: 66, weight: 700 })
    + text(x, 322, 'Adebayo Suraj', { size: 66, weight: 700 })
    + `<rect x="${x}" y="352" width="72" height="6" rx="3" fill="${ORANGE}"/>`
    + text(x, 404, 'CEO & Principal Surveyor', { size: 30, weight: 700, fill: ORANGE_DARK })
    + text(x, 446, 'Sourceline Limited · Sangotedo, Lagos', { size: 26, weight: 600, fill: GREY })
    + chipParts.join(''));

  await write(asset('og', 'fajimi-adebayo-suraj.jpg'), sharp({ create: { width: W, height: H, channels: 3, background: '#FFFFFF' } })
    .composite([
      { input: photo, left: 0, top: 0 },
      { input: type, left: 0, top: 0 },
      await containLayer(logo, x, 56, 610, 70),
    ])
    .jpeg({ quality: 84, mozjpeg: true }));
}

async function ceoPortraits() {
  await mkdir(asset('images', 'ceo'), { recursive: true });

  // 4:5 portrait — head with headroom, cropped at mid-shin.
  await write(asset('images', 'ceo', 'fajimi-adebayo-suraj-portrait.jpg'), sharp(CEO_PHOTO)
    .extract({ left: 0, top: 300, width: 2560, height: 3200 })
    .resize(1000, 1250, { fit: 'cover' })
    .jpeg({ quality: 82, mozjpeg: true }));

  // Square head-and-shoulders — the controller he is reading stays in frame.
  await write(asset('images', 'ceo', 'fajimi-adebayo-suraj-headshot.jpg'), sharp(CEO_PHOTO)
    .extract({ left: 400, top: 380, width: 1500, height: 1500 })
    .resize(800, 800, { fit: 'cover' })
    .jpeg({ quality: 84, mozjpeg: true }));
}

// Fixed-size thumbnails for the project cards on the CEO page (the same ids as
// SELECTED_PROJECT_IDS in src/pages/Ceo.jsx), so the page doesn't pull
// 2560px originals to fill small boxes.
const PROJECT_THUMBS = [
  [1, '20250516_111224.jpg.jpeg'],
  [15, '20250516_120004.jpg.jpeg'],
  [18, '20260203_101036.jpg.jpeg'],
  [12, '20250906_135608.jpg.jpeg'],
  [2, '20250516_130158.jpg.jpeg'],
  [8, '20260204_120313.jpg.jpeg'],
];

async function projectThumbs() {
  await mkdir(asset('images', 'projects'), { recursive: true });
  for (const [id, file] of PROJECT_THUMBS) {
    await write(asset('images', 'projects', `thumb-${id}.jpg`), sharp(asset('images', file))
      .resize(768, 512, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 76, mozjpeg: true }));
  }
}

await mkdir(asset('og'), { recursive: true });
const logo = await trimmedLogo();

await defaultCard(logo);
await ceoCard(logo);
await ceoPortraits();
await projectThumbs();

for (const { file, width, height, size } of outputs) {
  console.log(`${path.relative(PUBLIC_DIR, file).replace(/\\/g, '/')}  ${width}x${height}  ${kb(size)}`);
}
