import { useEffect } from 'react';
import { isArchivedPath } from '../utils/newsroomScope.mjs';

const SITE_ORIGIN = String(
  import.meta.env.VITE_SITE_URL || 'https://dothihoalac.vn',
)
  .trim()
  .replace(/\/+$/, '');
const SITE_NAME = 'Đô Thị Hòa Lạc';
const DEFAULT_DESCRIPTION =
  'Tin tức địa phương, quy hoạch, hạ tầng, kinh tế và đời sống tại Hòa Lạc.';
const DEFAULT_SOCIAL_IMAGE = `${SITE_ORIGIN}/Logo2.png`;
const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const PRIVATE_PATH_PREFIXES = [
  '/tai-khoan',
  '/admin',
  '/quan-tri',
  '/studio',
  '/dang-bai',
  '/dang-nhap',
  '/dang-ky',
  '/quen-mat-khau',
  '/dat-lai-mat-khau',
  '/xac-thuc-email',
  '/xac-thuc-so-dien-thoai',
  '/gui-tin',
];

const CANONICAL_ALIASES = new Map([
  ['/dieu-khoan', '/dieu-khoan-su-dung'],
  ['/chinh-sach-quyen-rieng', '/chinh-sach-quyen-rieng-tu'],
  ['/trang/gioi-thieu', '/gioi-thieu'],
  ['/trang/dieu-khoan-su-dung', '/dieu-khoan-su-dung'],
  ['/trang/chinh-sach-quyen-rieng-tu', '/chinh-sach-quyen-rieng-tu'],
  ['/trang/quy-dinh-dang-bai', '/quy-dinh-dang-bai'],
]);

function absoluteUrl(value = '') {
  const input = String(value || '').trim();
  if (!input) return '';

  try {
    return new URL(input, SITE_ORIGIN).toString();
  } catch {
    return '';
  }
}

function normalizeCanonicalPath(pathname = '/') {
  let path = String(pathname || '/').replace(/\/{2,}/g, '/');
  if (!path.startsWith('/')) path = `/${path}`;

  const articleAlias = path.match(/^\/tin-tuc\/[^/]+\/([^/]+)\/?$/);
  if (articleAlias?.[1]) {
    path = `/tin-tuc/${articleAlias[1]}`;
  }

  if (path.length > 1) path = path.replace(/\/+$/, '');
  path = CANONICAL_ALIASES.get(path) || path;
  return path || '/';
}

function shouldNoindexPath(pathname = '') {
  const normalized = String(pathname || '');
  if (normalized === '/tim-kiem' || normalized.startsWith('/tim-kiem/')) return true;

  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function isAreaPath(pathname = '') {
  return /^\/khu-vuc\/[^/]+\/?$/.test(String(pathname || ''));
}

function inferOpenGraphType(pathname, requestedType) {
  if (requestedType && requestedType !== 'website') return requestedType;
  return /^\/tin-tuc\/[^/]+/.test(String(pathname || '')) ? 'article' : 'website';
}

function ensureMeta(selector, attributes) {
  let element = document.head.querySelector(selector);

  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });

  return element;
}

function setNamedMeta(name, content) {
  ensureMeta(`meta[name="${name}"]`, { name, content });
}

function setPropertyMeta(property, content) {
  ensureMeta(`meta[property="${property}"]`, { property, content });
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');

  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }

  link.href = href;
}

function compactJsonLd(value) {
  if (!value || typeof value !== 'object') return null;

  if (Array.isArray(value)) {
    return value.map(compactJsonLd).filter(Boolean);
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => item !== undefined && item !== null && item !== '')
      .map(([key, item]) => [
        key,
        typeof item === 'object' ? compactJsonLd(item) : item,
      ]),
  );
}

function globalStructuredData() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      url: SITE_ORIGIN,
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_SOCIAL_IMAGE,
      },
      areaServed: {
        '@type': 'Place',
        name: 'Hòa Lạc, Hà Nội, Việt Nam',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: SITE_NAME,
      url: SITE_ORIGIN,
      publisher: { '@id': ORGANIZATION_ID },
      inLanguage: 'vi-VN',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_ORIGIN}/tim-kiem?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

function defaultPageStructuredData({ title, description, canonicalUrl, currentPath }) {
  const isArticle = /^\/tin-tuc\/[^/]+/.test(currentPath);
  const isArea = isAreaPath(currentPath);

  if (isArea) {
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${canonicalUrl}#webpage`,
      name: `${title} - Tin tức địa phương`,
      description,
      url: canonicalUrl,
      inLanguage: 'vi-VN',
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORGANIZATION_ID },
      about: {
        '@type': 'Place',
        '@id': `${canonicalUrl}#place`,
        name: title,
        containedInPlace: {
          '@type': 'AdministrativeArea',
          name: 'Hà Nội, Việt Nam',
        },
      },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Trang chủ',
            item: SITE_ORIGIN,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: title,
            item: canonicalUrl,
          },
        ],
      },
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': isArticle ? 'Article' : 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    name: title,
    headline: isArticle ? title : undefined,
    description,
    url: canonicalUrl,
    inLanguage: 'vi-VN',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: isArticle
      ? { '@type': 'WebPage', '@id': canonicalUrl }
      : undefined,
  };
}

function combineStructuredData(custom, page) {
  const customItems = custom
    ? Array.isArray(custom)
      ? custom
      : [custom]
    : [page];

  return [...globalStructuredData(), ...customItems];
}

export function useDocumentTitle(
  title,
  description = '',
  {
    canonical = '',
    image = '',
    type = 'website',
    noindex = false,
    jsonLd = null,
  } = {},
) {
  useEffect(() => {
    const plainTitle = String(title || SITE_NAME).trim() || SITE_NAME;
    const currentPath = typeof window !== 'undefined'
      ? window.location.pathname || '/'
      : '/';
    const areaPage = isAreaPath(currentPath);
    const fullTitle = plainTitle.includes(SITE_NAME)
      ? plainTitle
      : areaPage
        ? `${plainTitle} | ${SITE_NAME}`
        : `${plainTitle} | ${SITE_NAME}`;
    const resolvedDescription = String(description || DEFAULT_DESCRIPTION).trim();
    const canonicalPath = normalizeCanonicalPath(currentPath);
    const candidate=absoluteUrl(canonical || canonicalPath);
    const canonicalUrl=candidate&&new URL(candidate).origin===new URL(SITE_ORIGIN).origin?candidate:absoluteUrl(canonicalPath)||SITE_ORIGIN;
    const customImageUrl = absoluteUrl(image);
    const imageUrl = customImageUrl || DEFAULT_SOCIAL_IMAGE;
    const removedPage = isArchivedPath(currentPath) || plainTitle === 'Không tìm thấy trang' || plainTitle === 'Không tìm thấy khu vực';
    const effectiveNoindex = Boolean(
      removedPage ||
      noindex ||
      shouldNoindexPath(currentPath) ||
      plainTitle === 'Không tìm thấy khu vực',
    );
    const openGraphType = inferOpenGraphType(currentPath, type);

    document.title = fullTitle;
    setNamedMeta('description', resolvedDescription);
    setNamedMeta(
      'robots',
      effectiveNoindex
        ? 'noindex,nofollow'
        : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1',
    );

    if (removedPage) document.head.querySelector('link[rel="canonical"]')?.remove();
    else setCanonical(canonicalUrl);

    setPropertyMeta('og:locale', 'vi_VN');
    setPropertyMeta('og:site_name', SITE_NAME);
    setPropertyMeta('og:type', openGraphType);
    setPropertyMeta('og:title', fullTitle);
    setPropertyMeta('og:description', resolvedDescription);
    if (removedPage) document.head.querySelector('meta[property="og:url"]')?.remove();
    else setPropertyMeta('og:url', canonicalUrl);
    setPropertyMeta('og:image', imageUrl);

    setNamedMeta('twitter:card', customImageUrl ? 'summary_large_image' : 'summary');
    setNamedMeta('twitter:title', fullTitle);
    setNamedMeta('twitter:description', resolvedDescription);
    setNamedMeta('twitter:image', imageUrl);

    if (effectiveNoindex) {
      document.head.querySelector('script[data-dthl-seo-jsonld="true"]')?.remove();
      return;
    }
    const pageStructuredData = defaultPageStructuredData({
      title: plainTitle,
      description: resolvedDescription,
      canonicalUrl,
      currentPath,
    });
    const structuredData = compactJsonLd(
      combineStructuredData(jsonLd, pageStructuredData),
    );

    let script = document.head.querySelector('script[data-dthl-seo-jsonld="true"]');
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.dthlSeoJsonld = 'true';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);
  }, [canonical, description, image, jsonLd, noindex, title, type]);
}
