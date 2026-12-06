import { SITE, absoluteUrl } from './site';

export interface BreadcrumbEntry {
  name: string;
  url: string;
}

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: `${SITE.brandZh} (${SITE.brandEn})`,
    url: SITE.domain,
    logo: absoluteUrl('/favicon.svg'),
    description: SITE.descriptionDefault,
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: `${SITE.brandZh}｜${SITE.brandEn}`,
    url: SITE.domain,
    inLanguage: SITE.lang,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE.domain}/search/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

export function buildArticleSchema(params: {
  type: 'Article' | 'TechArticle' | 'HowTo' | 'BlogPosting';
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  updatedAt: string;
  keywords?: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': params.type,
    headline: params.title,
    name: params.title,
    description: params.description,
    url: absoluteUrl(params.url),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absoluteUrl(params.url),
    },
    inLanguage: SITE.lang,
    datePublished: params.publishedAt,
    dateModified: params.updatedAt,
    author: {
      '@type': 'Organization',
      name: `${SITE.brandZh}编辑部`,
      url: absoluteUrl('/about/'),
    },
    publisher: {
      '@type': 'Organization',
      name: `${SITE.brandZh} (${SITE.brandEn})`,
      url: SITE.domain,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/favicon.svg'),
      },
    },
    ...(params.keywords && params.keywords.length > 0 ? { keywords: params.keywords.join(', ') } : {}),
  };
}

export function buildCollectionSchema(params: {
  title: string;
  description: string;
  url: string;
  items?: { name: string; url: string }[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: params.title,
    description: params.description,
    url: absoluteUrl(params.url),
    inLanguage: SITE.lang,
    ...(params.items && params.items.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: params.items.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: item.name,
              url: absoluteUrl(item.url),
            })),
          },
        }
      : {}),
  };
}
