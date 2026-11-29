import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { blogPosts, principal, principalFaqs, projects } from '../data';
import { buildHead } from '../seo/head';
import { postMeta, resolvePageMeta, staticMeta } from '../seo/meta';
import { breadcrumbSchema, organizationSchema, websiteSchema } from '../seo/schema';
import { SITE, absUrl } from '../seo/site';

const SITE_NAME = 'Sourceline Limited';
// Project and blog copy comes from content data, so only its presence is asserted, not its length.
const isDataDriven = (route) => route.startsWith('/portfolio/') || route.startsWith('/blog/');
const handWrittenRoutes = Object.keys(staticMeta).filter((route) => !isDataDriven(route));
const finalTitle = (page) => page.fullTitle ?? `${page.title} | ${SITE_NAME}`;
const canonicalOf = (page) => buildHead(page).find((tag) => tag.attrs?.rel === 'canonical')?.attrs.href;
const sitemapUrls = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8')
  .match(/<loc>([^<]+)<\/loc>/g)
  .map((loc) => loc.replace(/<\/?loc>/g, ''));

describe('page titles and descriptions', () => {
  it('fit every hand-written page into a search result listing', () => {
    expect(handWrittenRoutes.length).toBeGreaterThan(10);
    for (const route of handWrittenRoutes) {
      const page = resolvePageMeta(route);
      const title = finalTitle(page);
      expect(title, route).toMatch(/Sourceline/);
      expect(title.length, `${route} title is ${title.length} characters`).toBeLessThanOrEqual(62);
      expect(page.description.length, route).toBeGreaterThan(70);
      expect(page.description.length, `${route} description is ${page.description.length} characters`).toBeLessThanOrEqual(160);
    }
  });

  it('never leave a data-driven page without a title or description', () => {
    for (const route of Object.keys(staticMeta).filter(isDataDriven)) {
      const page = resolvePageMeta(route);
      expect(page.title, route).toBeTruthy();
      expect(page.description, route).toBeTruthy();
      expect(page.image, route).toBeTruthy();
    }
  });

  it('are unique, so no two pages compete for the same query', () => {
    const titles = Object.keys(staticMeta).map((route) => finalTitle(resolvePageMeta(route)));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('cover the pages that matter most', () => {
    for (const route of ['/', '/about', principal.url, '/contact', '/verify', '/point-converter']) {
      expect(staticMeta, route).toHaveProperty(route);
    }
    expect(finalTitle(resolvePageMeta(principal.url))).toContain(principal.name);
  });
});

describe('canonical URLs', () => {
  it('point every page at itself', () => {
    for (const route of Object.keys(staticMeta)) {
      expect(canonicalOf(resolvePageMeta(route)), route).toBe(absUrl(route));
    }
  });

  it('are withheld from pages that must not be indexed', () => {
    const page = resolvePageMeta('/missing-page', { title: 'Page Not Found', noindex: true });
    const head = buildHead(page);
    expect(head.some((tag) => tag.attrs?.rel === 'canonical')).toBe(false);
    expect(head.find((tag) => tag.attrs?.name === 'robots').attrs.content).toContain('noindex');
  });

  it('keep a trailing slash on the home page only', () => {
    expect(canonicalOf(resolvePageMeta('/'))).toBe(`${SITE.url}/`);
    expect(canonicalOf(resolvePageMeta('/about'))).toBe(`${SITE.url}/about`);
  });
});

describe('sitemap', () => {
  it('lists every public route once, and nothing else', () => {
    expect(new Set(sitemapUrls).size).toBe(sitemapUrls.length);
    expect([...sitemapUrls].sort()).toEqual(Object.keys(staticMeta).map(absUrl).sort());
  });

  it('uses the same URL for each page as its canonical tag', () => {
    for (const route of Object.keys(staticMeta)) {
      expect(sitemapUrls, route).toContain(canonicalOf(resolvePageMeta(route)));
    }
  });
});

describe('structured data', () => {
  const graphFor = (page) => [organizationSchema(), websiteSchema(), breadcrumbSchema(page.breadcrumb), ...page.extraSchema].filter(Boolean);

  it('serialises for every route without reusing an @id', () => {
    for (const route of Object.keys(staticMeta)) {
      const graph = graphFor(resolvePageMeta(route));
      expect(() => JSON.stringify(graph), route).not.toThrow();
      const ids = graph.map((node) => node['@id']).filter(Boolean);
      expect(new Set(ids).size, route).toBe(ids.length);
      expect(graph.map((node) => node['@type']), route).toContain('ProfessionalService');
    }
  });

  it('trails from the home page to the current one', () => {
    const trail = breadcrumbSchema(resolvePageMeta(principal.url).breadcrumb);
    expect(trail.itemListElement.map((item) => item.item)).toEqual([
      `${SITE.url}/`, `${SITE.url}/about`, absUrl(principal.url),
    ]);
  });

  it('describes the CEO with the registration number the public register lists', () => {
    const graph = graphFor(resolvePageMeta(principal.url));
    const person = graph.find((node) => node['@type'] === 'Person');
    const profile = graph.find((node) => node['@type'] === 'ProfilePage');
    const faq = graph.find((node) => node['@type'] === 'FAQPage');

    expect(person.name).toBe(principal.name);
    expect(person.hasCredential[0].identifier).toBe(principal.surconNumber);
    expect(person.worksFor['@id']).toBe(organizationSchema()['@id']);
    expect(profile.mainEntity).toEqual({ '@id': person['@id'] });
    expect(faq.mainEntity).toHaveLength(principalFaqs.length);
    expect(faq.mainEntity.map((entry) => entry.name)).toEqual(principalFaqs.map((entry) => entry.question));
  });

  it('answers the FAQ questions shown on the Contact and Home pages', () => {
    for (const route of ['/', '/contact']) {
      const faq = graphFor(resolvePageMeta(route)).find((node) => node['@type'] === 'FAQPage');
      expect(faq.mainEntity.length, route).toBe(4);
    }
  });

  it('treats each service as a service and each project as a page in the Projects trail', () => {
    expect(graphFor(resolvePageMeta('/services/boundary-surveys')).some((node) => node['@type'] === 'Service')).toBe(true);
    for (const project of projects) {
      const page = resolvePageMeta(`/portfolio/${project.id}`);
      expect(page.breadcrumb.at(-1).name, project.title).toBe(project.title);
      expect(page.title, project.title).toMatch(new RegExp(`^${project.title} Survey in `));
    }
  });

  it('treats blog posts as articles published on their publication date', () => {
    for (const post of blogPosts) {
      const meta = postMeta(post);
      expect(meta.type, post.slug).toBe('article');
      expect(meta.publishedTime, post.slug).toBe(new Date(post.published_at).toISOString());
      expect(meta.schema[0], post.slug).toMatchObject({ '@type': 'Article', headline: post.title });
    }
  });

  it('keeps working when a blog record has a broken date or an unusable image', () => {
    const meta = postMeta({ title: 'Draft', excerpt: 'Text', published_at: 'not a date', image: 'data:image/png;base64,AAAA' });
    expect(meta.publishedTime).toBeUndefined();
    expect(meta.schema[0]).not.toHaveProperty('datePublished');
    expect(resolvePageMeta('/blog/draft', meta).image).toBe(SITE.defaultImage);
  });
});
