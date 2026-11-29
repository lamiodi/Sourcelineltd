// Per-route search metadata: the single place where every page's title and
// description live. Resolved at runtime by <SEO> and at build time by the head
// prerender, so both always agree.
//
// `title` gets "| Sourceline Limited" appended; use `fullTitle` when the brand is
// already in it. Aim for <= 60 characters of final title and <= 160 of
// description — src/test/seo.test.js enforces both.
//
// `prerender: false` marks routes whose content can also come from the database
// (projects, blog posts): their tags are set at runtime from the live record
// instead of being frozen into static HTML.
import { blogPosts, contactFaqs, homeFaqs, principal, principalFaqs, projects, services } from '../data.js';
import { articleSchema, faqSchema, profileSchema, serviceSchema } from './schema.js';
import { SITE, absUrl, isShareableImage, normalizePath } from './site.js';

const HOME = { name: 'Home', path: '/' };
const SERVICES = { name: 'Services', path: '/services' };
const PROJECTS = { name: 'Projects', path: '/portfolio' };
const BLOG = { name: 'Blog', path: '/blog' };
const ABOUT = { name: 'About', path: '/about' };
const leaf = (name, path) => ({ name, path });

const SERVICE_META = {
  'boundary-surveys': {
    title: 'Boundary Surveys in Lagos, Nigeria',
    description:
      "Boundary surveys that fix your property lines with GNSS and total station precision, for land purchase, " +
      "C of O, Governor's Consent and dispute resolution.",
  },
  'topographic-surveys': {
    title: 'Topographic Surveys in Nigeria',
    description:
      'Topographic surveys mapping terrain, contours, structures and drainage for construction and building approval in ' +
      'Nigeria. Contour plans, DTM and CAD files.',
  },
  'engineering-surveys': {
    title: 'Engineering Surveys for Construction',
    description:
      'Setting out, site control, as-built checks and volume calculations for roads, bridges and building projects ' +
      'in Nigeria, verified before work proceeds.',
  },
  'gis-mapping': {
    title: 'GIS & Mapping Solutions in Nigeria',
    description:
      'GIS and mapping solutions in Nigeria: spatial databases, thematic maps, asset mapping and web map applications for ' +
      'developers, utilities and government.',
  },
  'hydrographic-surveys': {
    title: 'Hydrographic Surveys in Nigeria',
    description:
      'Hydrographic and bathymetric surveys of rivers, lagoons and harbours in Nigeria for dredging, jetty and bridge design, ' +
      'and environmental monitoring.',
    // The source image is WebP, which social crawlers don't reliably preview.
    image: SITE.defaultImage,
  },
  'route-surveys': {
    title: 'Route Surveys for Roads & Pipelines',
    description:
      'Route surveys for roads, pipelines, transmission lines and rail corridors in Nigeria, from reconnaissance and ' +
      'alignment to right-of-way and as-built surveys.',
  },
};

const serviceEntries = Object.fromEntries(
  services.map((service) => {
    const path = `/services/${service.slug}`;
    const copy = SERVICE_META[service.slug];
    return [
      path,
      {
        title: copy.title,
        description: copy.description,
        image: copy.image ?? service.image,
        imageAlt: `${service.title} — Sourceline Limited`,
        breadcrumb: [HOME, SERVICES, leaf(service.title, path)],
        schema: [serviceSchema({ name: service.title, description: service.description, url: path, serviceType: service.title })],
      },
    ];
  })
);

const projectEntries = Object.fromEntries(
  projects.map((project) => {
    const path = `/portfolio/${project.id}`;
    return [
      path,
      {
        title: projectTitle(project),
        description: project.description,
        image: project.image,
        imageAlt: projectImageAlt(project),
        // Named after the project, as on the page itself — not after the longer title tag.
        breadcrumb: [HOME, PROJECTS, leaf(project.title, path)],
        prerender: false,
      },
    ];
  })
);

const postEntries = Object.fromEntries(
  blogPosts.map((post) => [`/blog/${post.slug}`, { ...postMeta(post), prerender: false }])
);

export const staticMeta = {
  '/': {
    title: 'Land Surveyor in Lagos, Nigeria',
    description:
      'SURCON-registered land surveyors in Sangotedo, Lagos. Boundary, topographic and engineering surveys, GIS mapping ' +
      'and registered survey plans. Get a quote.',
    breadcrumb: [HOME],
    schema: [faqSchema(homeFaqs)],
  },
  '/about': {
    fullTitle: 'About Sourceline Limited | Land Surveyors in Lagos, Nigeria',
    description:
      'Sourceline Limited (RC 1572232) is a SURCON-registered surveying and geoinformatics firm in Lagos, ' +
      `led by CEO ${principal.displayName} (SURCON ${principal.surconNumber}).`,
    breadcrumb: [HOME, ABOUT],
  },
  [principal.url]: {
    fullTitle: `${principal.name} | CEO & Principal Surveyor, Sourceline`,
    description:
      'Fajimi Adebayo Suraj is a Nigerian land surveyor: CEO and Principal Surveyor of Sourceline Limited, ' +
      'a SURCON-registered firm in Lagos. Profile and credentials.',
    image: '/og/fajimi-adebayo-suraj.jpg',
    imageAlt: `${principal.displayName}, CEO & Principal Surveyor of Sourceline Limited`,
    breadcrumb: [HOME, ABOUT, leaf(principal.name, principal.url)],
    schema: [...profileSchema(), faqSchema(principalFaqs)],
  },
  '/services': {
    title: 'Land Surveying Services in Lagos',
    description:
      'Boundary, topographic, engineering, GIS, hydrographic and route surveys in Lagos and across Nigeria ' +
      'by SURCON-registered surveyors. Request a consultation.',
    breadcrumb: [HOME, SERVICES],
  },
  '/services/land-surveying': {
    title: 'Land Surveying in Lagos, Nigeria',
    description:
      "Cadastral and boundary surveys in Lagos by a SURCON-registered surveyor. Registered survey plans, beacons " +
      "and charting for C of O and Governor's Consent.",
    image: '/images/whatsapp_20260212_105308.jpg',
    imageAlt: 'Land surveying fieldwork with a total station — Sourceline Limited',
    breadcrumb: [HOME, SERVICES, leaf('Land Surveying', '/services/land-surveying')],
    schema: [serviceSchema({
      name: 'Land Surveying',
      description: 'Cadastral and boundary surveys in Lagos, Nigeria by a SURCON-registered surveyor.',
      url: '/services/land-surveying',
      serviceType: 'Land Surveying',
    })],
  },
  '/services/engineering-survey': {
    title: 'Engineering Survey Services in Lagos',
    description:
      'Engineering surveys for construction in Nigeria: site control, setting out, as-built surveys and monitoring ' +
      'for roads, bridges, pipelines and buildings.',
    image: '/images/engineering_survey.png',
    imageAlt: 'Engineering survey support for a construction project — Sourceline Limited',
    breadcrumb: [HOME, SERVICES, leaf('Engineering Survey', '/services/engineering-survey')],
    schema: [serviceSchema({
      name: 'Engineering Survey',
      description: 'Site control, setting out, as-built surveys and deformation monitoring for construction projects in Nigeria.',
      url: '/services/engineering-survey',
      serviceType: 'Engineering Survey',
    })],
  },
  '/services/digital-mapping': {
    title: 'Digital Mapping & GIS Services',
    description:
      'Digital mapping and GIS services in Lagos, Nigeria: drone and aerial mapping, georeferenced site maps and ' +
      'GIS-ready deliverables for planning and development.',
    image: '/images/20260204_120452.jpg.jpeg',
    imageAlt: 'Aerial drone view of a development site in Lagos — Sourceline Limited',
    breadcrumb: [HOME, SERVICES, leaf('Digital Mapping', '/services/digital-mapping')],
    schema: [serviceSchema({
      name: 'Digital Mapping',
      description: 'Digital mapping and GIS services in Lagos, Nigeria for planning and development.',
      url: '/services/digital-mapping',
      serviceType: 'Digital Mapping',
    })],
  },
  ...serviceEntries,
  '/portfolio': {
    title: 'Surveying Projects in Lagos, Nigeria',
    description:
      'Estate layout, boundary and topographic survey projects delivered by Sourceline Limited in Lagos, ' +
      'including Isimi Lagos, Urban Prime and The Icon.',
    breadcrumb: [HOME, PROJECTS],
  },
  ...projectEntries,
  '/contact': {
    title: 'Contact a Land Surveyor in Lagos',
    description:
      `Request a survey or land verification from Sourceline Limited, Lagos. Call or WhatsApp ${SITE.phoneDisplay}, ` +
      `email ${SITE.email}.`,
    breadcrumb: [HOME, leaf('Contact', '/contact')],
    schema: [faqSchema(contactFaqs)],
  },
  '/blog': {
    title: 'Surveying Blog & Property Guides',
    description:
      "Practical guides on land surveying and property in Nigeria: land titles, C of O and Governor's Consent, " +
      'topographic surveys, GIS and how to avoid land scams.',
    breadcrumb: [HOME, BLOG],
  },
  ...postEntries,
  '/verify': {
    fullTitle: 'Verify Sourceline Limited: SURCON & CAC Registration',
    description:
      'Verify Sourceline Limited before you pay: CAC RC 1572232, our Principal Surveyor’s SURCON registration ' +
      'and our office in Sangotedo, Lagos.',
    breadcrumb: [HOME, leaf('Verify Credentials', '/verify')],
  },
  '/point-converter': {
    fullTitle: 'Free Survey Point Converter | Sourceline Limited',
    description:
      'Free survey point converter: convert AutoCAD and DGPS CSV points, generate scripts and DXF files, ' +
      'and transform coordinates between Minna and WGS84.',
    breadcrumb: [HOME, leaf('Point Converter', '/point-converter')],
  },
  '/privacy': {
    fullTitle: 'Privacy Policy | Sourceline Limited',
    description:
      'How Sourceline Limited collects, uses and protects the personal information you share through this website.',
    breadcrumb: [HOME, leaf('Privacy Policy', '/privacy')],
  },
};

// Function declarations on purpose: the entry tables above call these while the module is still initialising.

/** Title pattern for a project page, shared by <ProjectDetail> and this manifest. */
export function projectTitle(project) {
  // "Ibeju-Lekki, Lagos" reads fine as "Ibeju-Lekki"; a bare "Lagos" is left alone.
  const area = project.location.replace(/,\s*Lagos$/, '');
  return `${project.title} Survey in ${area}`;
}

export function projectImageAlt(project) {
  return `${project.title} estate, ${project.location} — survey by Sourceline Limited`;
}

/** Meta and Article schema for a blog post, shared by <BlogDetail> and this manifest. */
export function postMeta(post, path = `/blog/${post.slug || post.id}`) {
  // A malformed date in the database must not take the page down with it.
  const date = new Date(post.published_at);
  const published = Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  const image = isShareableImage(post.image) ? post.image : undefined;

  return {
    title: post.title,
    description: post.excerpt,
    image,
    imageAlt: post.title,
    type: 'article',
    publishedTime: published,
    modifiedTime: published,
    author: post.author,
    tags: post.category ? [post.category] : [],
    breadcrumb: [HOME, BLOG, leaf(post.title, path)],
    schema: [articleSchema({
      title: post.title,
      description: post.excerpt,
      url: path,
      image,
      datePublished: published,
      dateModified: published,
      authorName: post.author,
      category: post.category,
    })],
  };
}

/**
 * Merge a route's manifest entry with whatever the page passed in.
 * Values the page passes win; the manifest fills the gaps.
 */
export function resolvePageMeta(path, overrides = {}) {
  const key = normalizePath(path);
  const entry = staticMeta[key] || {};
  const title = overrides.title ?? entry.title;
  const breadcrumb = overrides.breadcrumb ?? entry.breadcrumb ?? (title ? [HOME, leaf(title, key)] : [HOME]);

  return {
    title,
    fullTitle: overrides.title ? undefined : entry.fullTitle,
    description: overrides.description ?? entry.description ?? SITE.description,
    url: absUrl(overrides.url ?? key),
    image: [overrides.image, entry.image].find(isShareableImage) ?? SITE.defaultImage,
    imageAlt: overrides.imageAlt ?? entry.imageAlt ?? SITE.defaultImageAlt,
    type: overrides.type ?? entry.type ?? 'website',
    noindex: overrides.noindex ?? entry.noindex ?? false,
    publishedTime: overrides.publishedTime ?? entry.publishedTime,
    modifiedTime: overrides.modifiedTime ?? entry.modifiedTime,
    author: overrides.author ?? entry.author,
    tags: overrides.tags ?? entry.tags,
    breadcrumb,
    // Schema passed by the page replaces the manifest's rather than adding to it,
    // so a page reusing its manifest entry doesn't describe itself twice.
    extraSchema: overrides.schema ?? entry.schema ?? [],
  };
}
