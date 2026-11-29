// Writes each route's search tags into the static HTML at build time.
//
// Google can render JavaScript, but it reads the raw HTML first, and the
// crawlers that build WhatsApp, Facebook, X and LinkedIn link previews never run
// it. Without this step every URL on the site shares the home page's title,
// description and preview card.
//
// For every prerenderable route in src/seo/meta.js this replaces the block
// between <!-- seo:start --> and <!-- seo:end --> in dist/index.html with that
// route's own tags, then writes the result beside it (dist/about.html for
// /about). Routes without a file still fall back to dist/index.html as before.
//
// Called from vite.config.js after every build. Manual run (from client/):
//   node scripts/prerender-head.mjs [distDir]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHead, headToHtml, jsonLdToHtml } from '../src/seo/head.js';
import { resolvePageMeta, staticMeta } from '../src/seo/meta.js';
import { breadcrumbSchema, organizationSchema, websiteSchema } from '../src/seo/schema.js';
import { SITE, absUrl } from '../src/seo/site.js';

const CLIENT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const SEO_BLOCK = /<!--\s*seo:start\s*-->[\s\S]*?<!--\s*seo:end\s*-->/;
// The home hero preload would waste bandwidth on every other route's LCP image.
const HOME_ONLY = /[ \t]*<!--\s*home-only:start\s*-->[\s\S]*?<!--\s*home-only:end\s*-->\r?\n?/;

export async function prerenderHead(distDir = path.join(CLIENT_ROOT, 'dist')) {
  const indexPath = path.join(distDir, 'index.html');
  const template = await readFile(indexPath, 'utf8');
  if (!SEO_BLOCK.test(template)) {
    throw new Error('index.html has no <!-- seo:start --> … <!-- seo:end --> block to fill');
  }

  const { default: sharp } = await import('sharp'); // devDependency, only needed here

  // Real pixel dimensions of the share image, so link previews render in one pass.
  const sizeOf = async (imageUrl) => {
    const url = new URL(imageUrl);
    if (url.origin !== SITE.url) return null;
    try {
      const { width, height } = await sharp(path.join(distDir, url.pathname)).metadata();
      return { width, height };
    } catch {
      return null;
    }
  };

  const written = [];
  for (const [route, entry] of Object.entries(staticMeta)) {
    if (entry.prerender === false) continue;

    const page = resolvePageMeta(route);
    const dims = await sizeOf(absUrl(page.image));
    const graph = [organizationSchema(), websiteSchema(), breadcrumbSchema(page.breadcrumb), ...page.extraSchema];
    const block = [
      '<!-- seo:start -->',
      `<!-- Generated for ${route} by scripts/prerender-head.mjs. Edit src/seo/meta.js, not this file. -->`,
      headToHtml(buildHead({ ...page, imageWidth: dims?.width, imageHeight: dims?.height }), { staticAttr: 'data-seo-static="true"' }),
      jsonLdToHtml(graph, { staticAttr: 'data-seo-static="true"' }),
      '<!-- seo:end -->',
    ].join('\n  ');

    // Function replacers: "$" sequences in the generated tags must stay literal.
    let html = template.replace(SEO_BLOCK, () => block);
    if (route !== '/') html = html.replace(HOME_ONLY, '');

    const out = route === '/' ? indexPath : path.join(distDir, `${route.slice(1)}.html`);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, html);
    written.push(path.relative(distDir, out).replace(/\\/g, '/'));
  }
  return written;
}

// Direct invocation: `node scripts/prerender-head.mjs [distDir]`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = await prerenderHead(process.argv[2]);
  console.log(`Pre-rendered search tags for ${files.length} route(s):`);
  for (const file of files) console.log(`  ${file}`);
}
