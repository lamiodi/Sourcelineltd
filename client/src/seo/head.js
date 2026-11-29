// Turns resolved page meta into <head> tags. Output is a list of plain
// descriptors so the same definition can be rendered by <SEO> at runtime and
// serialised to static HTML by the build-time prerender.
import { SITE, absUrl } from './site.js';

const INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

/**
 * @param {object} page
 * @param {string} page.title         Page-specific title; the site name is appended
 * @param {string} [page.fullTitle]   Use instead of `title` when the site name is already in it
 * @param {string} page.description
 * @param {string} page.url           Absolute canonical URL
 * @param {string} page.image         Site-relative or absolute share image
 * @param {string} page.imageAlt
 * @param {number} [page.imageWidth]
 * @param {number} [page.imageHeight]
 * @param {'website'|'article'} [page.type]
 * @param {boolean} [page.noindex]
 * @param {string} [page.publishedTime]  ISO date, article pages only
 * @param {string} [page.modifiedTime]   ISO date, article pages only
 * @param {string} [page.author]         Author name, article pages only
 * @param {string[]} [page.tags]
 */
export function buildHead(page) {
  const title = page.fullTitle ?? `${page.title} | ${SITE.name}`;
  const image = absUrl(page.image);
  const meta = (attrs) => ({ tag: 'meta', attrs });

  const head = [
    { tag: 'title', text: title },
    // A page that shouldn't be indexed has nothing worth consolidating into.
    ...(page.noindex ? [] : [{ tag: 'link', attrs: { rel: 'canonical', href: page.url } }]),
    meta({ name: 'robots', content: page.noindex ? 'noindex, follow' : INDEXABLE }),
    meta({ name: 'description', content: page.description }),
    meta({ property: 'og:type', content: page.type ?? 'website' }),
    meta({ property: 'og:site_name', content: SITE.name }),
    meta({ property: 'og:locale', content: SITE.locale }),
    meta({ property: 'og:title', content: title }),
    meta({ property: 'og:description', content: page.description }),
    meta({ property: 'og:url', content: page.url }),
    meta({ property: 'og:image', content: image }),
    meta({ property: 'og:image:alt', content: page.imageAlt }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
    meta({ name: 'twitter:title', content: title }),
    meta({ name: 'twitter:description', content: page.description }),
    meta({ name: 'twitter:image', content: image }),
    meta({ name: 'twitter:image:alt', content: page.imageAlt }),
  ];

  if (page.imageWidth && page.imageHeight) {
    head.push(meta({ property: 'og:image:width', content: String(page.imageWidth) }));
    head.push(meta({ property: 'og:image:height', content: String(page.imageHeight) }));
  }

  if (page.type === 'article') {
    if (page.publishedTime) head.push(meta({ property: 'article:published_time', content: page.publishedTime }));
    if (page.modifiedTime) head.push(meta({ property: 'article:modified_time', content: page.modifiedTime }));
    if (page.author) head.push(meta({ property: 'article:author', content: page.author }));
    for (const tag of page.tags ?? []) head.push(meta({ property: 'article:tag', content: tag }));
  }

  return head;
}

const escapeHtml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Serialise descriptors to HTML. `staticAttr` tags the output so the runtime
 * <SEO> component can clear it once React takes over the document head.
 */
export function headToHtml(head, { staticAttr } = {}) {
  const mark = staticAttr ? ` ${staticAttr}` : '';
  return head
    .map(({ tag, text, attrs }) => {
      const attributes = Object.entries(attrs ?? {})
        .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
        .join(' ');
      return text !== undefined ? `<${tag}${mark}>${escapeHtml(text)}</${tag}>` : `<${tag}${attributes ? ` ${attributes}` : ''}${mark} />`;
    })
    .join('\n  ');
}

/** Wrap schema objects in one @graph script element ("<" is escaped so nothing can close the tag early). */
export function jsonLdToHtml(graph, { staticAttr } = {}) {
  const nodes = graph.filter(Boolean);
  if (!nodes.length) return '';
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
  return `<script type="application/ld+json"${staticAttr ? ` ${staticAttr}` : ''}>${json}</script>`;
}
