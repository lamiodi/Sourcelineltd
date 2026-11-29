// JSON-LD builders. Every function returns plain objects (or null), so callers
// can drop them straight into a single @graph script.
import { principal } from '../data.js';
import { SITE, absUrl, idFor } from './site.js';

const ORG_ID = idFor('/', 'organization');
const SITE_ID = idFor('/', 'website');
const PERSON_ID = idFor(principal.url, 'person');

/** The firm. Used on every page as the node other schemas point back to. */
export function organizationSchema() {
  return {
    '@type': 'ProfessionalService',
    '@id': ORG_ID,
    name: SITE.name,
    url: SITE.url,
    logo: absUrl(SITE.logo),
    image: absUrl(SITE.defaultImage),
    description: SITE.description,
    slogan: 'Verify the Land. Protect Your Investment.',
    foundingDate: SITE.foundingDate,
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'CAC RC Number',
      value: SITE.rcNumber,
    },
    telephone: SITE.phone,
    email: SITE.email,
    address: { '@type': 'PostalAddress', ...SITE.address },
    geo: { '@type': 'GeoCoordinates', ...SITE.geo },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: SITE.openingHours.days,
      opens: SITE.openingHours.opens,
      closes: SITE.openingHours.closes,
    },
    areaServed: ['Lagos', 'Nigeria'],
    sameAs: [SITE.instagram],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: SITE.phone,
      contactType: 'sales',
      availableLanguage: 'en',
      areaServed: 'NG',
    },
    knowsAbout: [
      'Land surveying',
      'Cadastral surveying',
      'Topographic surveying',
      'Engineering surveying',
      'Geographic information systems',
      'Digital mapping',
    ],
  };
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: SITE.url,
    name: SITE.name,
    description: SITE.description,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-NG',
  };
}

/** `crumbs` is [{ name, path }] from the home page down to the current page. */
export function breadcrumbSchema(crumbs) {
  if (!crumbs?.length) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absUrl(crumb.path),
    })),
  };
}

export function serviceSchema({ name, description, url, serviceType }) {
  return {
    '@type': 'Service',
    name,
    description,
    url: absUrl(url),
    serviceType,
    provider: { '@id': ORG_ID },
    areaServed: { '@type': 'Country', name: 'Nigeria' },
  };
}

export function articleSchema({ title, description, url, image, datePublished, dateModified, authorName, category }) {
  return {
    '@type': 'Article',
    headline: title,
    description,
    url: absUrl(url),
    mainEntityOfPage: absUrl(url),
    image: [absUrl(image ?? SITE.defaultImage)],
    // Omitted rather than faked when a record has no usable date.
    ...(datePublished ? { datePublished, dateModified: dateModified || datePublished } : {}),
    inLanguage: 'en-NG',
    author: { '@type': 'Person', name: authorName, worksFor: { '@id': ORG_ID } },
    publisher: { '@id': ORG_ID },
    articleSection: category,
  };
}

/** `faqs` is [{ question, answer }] and must mirror questions visible on the page. */
export function faqSchema(faqs) {
  if (!faqs?.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

/** The CEO's profile page and the person it describes. */
export function profileSchema() {
  const pageUrl = absUrl(principal.url);
  return [
    {
      '@type': 'ProfilePage',
      '@id': idFor(principal.url, 'profilepage'),
      url: pageUrl,
      name: `${principal.name} — ${principal.jobTitle}`,
      description: principal.summary,
      inLanguage: 'en-NG',
      isPartOf: { '@id': SITE_ID },
      mainEntity: { '@id': PERSON_ID },
    },
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: principal.name,
      givenName: principal.givenName,
      familyName: principal.familyName,
      honorificPrefix: 'Surv.',
      jobTitle: principal.jobTitle,
      description: principal.summary,
      url: pageUrl,
      image: absUrl(principal.headshot),
      worksFor: { '@id': ORG_ID },
      knowsAbout: principal.expertise.map((item) => item.title),
      sameAs: [principal.appsn.profileUrl],
      memberOf: [
        {
          '@type': 'Organization',
          name: 'Nigerian Institution of Surveyors',
        },
        {
          '@type': 'Organization',
          name: 'Association of Private Practising Surveyors of Nigeria (APPSN), Lagos Branch',
          url: 'https://appsnlagos.com/',
        },
      ],
      hasCredential: [
        {
          '@type': 'EducationalOccupationalCredential',
          name: 'Registered Surveyor',
          credentialCategory: 'professional license',
          identifier: principal.surconNumber,
          recognizedBy: {
            '@type': 'Organization',
            name: 'Surveyors Council of Nigeria (SURCON)',
            url: SITE.surconPortal,
          },
        },
      ],
    },
  ];
}
