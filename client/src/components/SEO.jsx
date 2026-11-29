import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { buildHead } from '../seo/head';
import { resolvePageMeta } from '../seo/meta';
import { breadcrumbSchema, organizationSchema, websiteSchema } from '../seo/schema';

/**
 * Sets the document head for the current route.
 *
 * With no props it looks the route up in the manifest (src/seo/meta.js). Pages
 * whose content comes from data or the API — projects, blog posts, the 404 —
 * pass their own values, which take precedence over the manifest.
 */
const SEO = ({
  title, description, image, imageAlt, type, noindex,
  publishedTime, modifiedTime, author, tags, breadcrumb, schema,
}) => {
  const { pathname } = useLocation();
  const page = resolvePageMeta(pathname, {
    title, description, image, imageAlt, type, noindex, publishedTime, modifiedTime, author, tags, breadcrumb, schema,
  });
  const head = buildHead(page);
  // The firm and site nodes appear on every page; the trail and page nodes follow.
  const graph = [organizationSchema(), websiteSchema(), breadcrumbSchema(page.breadcrumb), ...page.extraSchema];
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph.filter(Boolean) }).replace(/</g, '\\u003c');

  // The build writes this route's tags into the static HTML, which is what
  // crawlers that don't run JavaScript see. React then takes over the head, and
  // those copies would go stale on the first client-side navigation — so clear
  // them. Helmet doesn't create a <title>: it writes into the existing one, so
  // that element is kept and only its marker removed.
  useEffect(() => {
    const head = document.head;
    head.querySelectorAll('title[data-seo-static]').forEach((el) => el.removeAttribute('data-seo-static'));
    head.querySelectorAll('meta[data-seo-static], link[data-seo-static], script[data-seo-static]').forEach((el) => el.remove());
  }, []);

  const keyFor = (tag, index) => `${index}:${tag.tag}:${tag.attrs?.name ?? tag.attrs?.property ?? tag.attrs?.rel ?? ''}`;

  // defer={false}: Helmet otherwise waits for an animation frame, which never
  // comes in a tab that isn't being painted — the head must change in the same
  // commit as the page, before the effect above runs.
  return (
    <Helmet defer={false}>
      {head.map((tag, index) => {
        if (tag.tag === 'title') return <title key={keyFor(tag, index)}>{tag.text}</title>;
        if (tag.tag === 'link') return <link key={keyFor(tag, index)} {...tag.attrs} />;
        return <meta key={keyFor(tag, index)} {...tag.attrs} />;
      })}
      <script type="application/ld+json">{jsonLd}</script>
    </Helmet>
  );
};

export default SEO;
