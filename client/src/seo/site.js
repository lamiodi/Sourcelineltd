// Site-wide facts shared by page meta, JSON-LD and the build-time head prerender.
// Plain ESM (no JSX, no browser APIs) so Vite's config can import it at build time.

export const SITE = {
  name: 'Sourceline Limited',
  url: 'https://www.sourcelineltd.com',
  locale: 'en_NG',
  description:
    'Sourceline Limited is a SURCON-registered land surveying and geoinformatics firm in Lagos, Nigeria. ' +
    'Boundary surveys, topographic and engineering surveys, GIS mapping and registered survey plans.',
  logo: '/images/companylogo.jpeg',
  defaultImage: '/og/sourceline-default.jpg',
  defaultImageAlt: 'Sourceline Limited — land surveying and geoinformatics, Lagos, Nigeria',
  rcNumber: '1572232',
  foundingDate: '2019-03-27',
  phone: '+2348034618227',
  phoneDisplay: '+234 803 461 8227',
  whatsapp: 'https://wa.me/2348034618227',
  email: 'fajimi.adebayo@sourcelineltd.com',
  address: {
    streetAddress: 'Crown Court Terrace, Vintage Estate, behind Mobil Petrol Station',
    addressLocality: 'Sangotedo',
    addressRegion: 'Lagos',
    addressCountry: 'NG',
  },
  geo: { latitude: 6.4702569, longitude: 3.650346 },
  // Shown in search listings if Google picks the firm up as a local business —
  // confirm with the office before relying on it.
  openingHours: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '17:00' },
  instagram: 'https://www.instagram.com/sourcelinelimited',
  surconRegister: 'https://www.accountsurcon.ng/verify_surveyor.php',
  surconPortal: 'https://surcon.gov.ng/',
  cacSearch: 'https://search.cac.gov.ng/home',
};

/** Resolve a site-relative path to an absolute URL (absolute URLs pass through). */
export const absUrl = (path = '/') =>
  /^https?:\/\//.test(path) ? path : `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;

/** Stable schema.org @id for a page, optionally suffixed to address a node on it. */
export const idFor = (path, suffix = '') => `${absUrl(path)}${suffix ? `#${suffix}` : ''}`;

/** Collapse a pathname to its canonical key: no trailing slash, root stays "/". */
export const normalizePath = (pathname) => {
  const stripped = pathname.replace(/\/+$/, '');
  return stripped === '' ? '/' : stripped;
};

/**
 * Whether an image reference can be handed to a social crawler: an absolute
 * URL or a site-relative path. Anything else (an inline data: URI from an old
 * upload, a missing value) falls back to the default share card.
 */
export const isShareableImage = (src) => typeof src === 'string' && /^(https?:\/\/|\/[^/]|\/$)/.test(src);
