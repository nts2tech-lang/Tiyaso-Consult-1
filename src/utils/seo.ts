import { DEFAULT_SITE_CONFIG, VERTICALS, VERTICAL_LIST } from '../data/catalog';
import {
  TIYASO_CIN,
  TIYASO_DIRECTOR_NAME,
  TIYASO_DIRECTOR_PORTRAIT,
  TIYASO_DIRECTOR_ROLE,
} from './backlinkSeo';
import type {
  AdvisoryPackage,
  BlogPost,
  DigitalProduct,
  FaqItem,
  PackageCategory,
  ServiceItem,
  SiteConfig,
  StaticRoutePath,
  VerticalMeta,
  VerticalSlug,
} from '../types/advisory';

export interface BreadcrumbItem {
  label: string;
  href: string;
}

export interface PageSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogLocale: string;
  keywords: string;
  breadcrumbs: BreadcrumbItem[];
  publishedTime?: string;
  modifiedTime?: string;
  articleSection?: string;
  articleAuthor?: string;
}

export interface VerticalMetaGeneratorInput {
  vertical: VerticalMeta;
  services: ServiceItem[];
  faqs?: FaqItem[];
  brandName?: string;
  region?: string;
  maxTitleLength?: number;
  maxDescriptionLength?: number;
}

export interface GeneratedVerticalMeta {
  title: string;
  description: string;
  keywords: string;
  serviceCount: number;
  topTopics: string[];
}

export interface ParsedRoute {
  kind: 'static' | 'blog-post' | 'not-found';
  pathname: string;
  staticRoute?: StaticRoutePath;
  blogSlug?: string;
}

export const STATIC_ROUTES: StaticRoutePath[] = [
  '/',
  '/about',
  '/services',
  '/packages',
  '/shop',
  '/services/business-growth',
  '/services/play-school',
  '/services/election-campaign',
  '/services/ngo-growth',
  '/services/digital-india',
  '/blog',
  '/contact',
  '/privacy-policy',
  '/terms-and-conditions',
  '/admin',
];

export interface FaqSchemaOptions {
  pageTitle: string;
  pageUrl: string;
  description: string;
  providerName: string;
}

export interface FaqPageJsonLd {
  '@context': 'https://schema.org';
  '@type': 'FAQPage';
  name: string;
  description: string;
  url: string;
  publisher: {
    '@type': 'Organization';
    name: string;
  };
  mainEntity: Array<{
    '@type': 'Question';
    name: string;
    acceptedAnswer: {
      '@type': 'Answer';
      text: string;
    };
  }>;
}

/**
 * Normalizes a pathname by trimming trailing slashes (except root '/').
 */
export function normalizePathname(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0].split('#')[0].trim();
  if (!clean || clean === '/') return '/';
  const withLeading = clean.startsWith('/') ? clean : `/${clean}`;
  return withLeading.replace(/\/+$/, '') || '/';
}

/**
 * Parses a URL pathname into a known static route, a blog article route (/blog/:slug),
 * or a clean 404 state (preventing silent Soft 404 redirects).
 */
export function parseAppRoute(
  rawPath: string,
  publishedBlogSlugs?: string[]
): ParsedRoute {
  const pathname = normalizePathname(rawPath);
  if (STATIC_ROUTES.includes(pathname as StaticRoutePath)) {
    return {
      kind: 'static',
      pathname,
      staticRoute: pathname as StaticRoutePath,
    };
  }
  if (pathname.startsWith('/blog/')) {
    const slug = pathname.slice('/blog/'.length).trim();
    if (slug && !slug.includes('/')) {
      if (!publishedBlogSlugs || publishedBlogSlugs.includes(slug)) {
        return {
          kind: 'blog-post',
          pathname,
          blogSlug: slug,
        };
      }
    }
  }
  return {
    kind: 'not-found',
    pathname,
  };
}

export const PUBLIC_ROBOTS_DIRECTIVE =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

/**
 * Resolves the canonical site base URL without a trailing slash.
 * Normalizes `www.tiyaso.com` and insecure `http://tiyaso.com` to `https://tiyaso.com`
 * so search engines consolidate all ranking signals onto one canonical origin.
 */
export function resolveCanonicalBaseUrl(
  configuredSiteUrl?: string,
  runtimeOrigin?: string
): string {
  const normalizeCanonicalOrigin = (raw: string): string => {
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (/^https?:\/\/(?:www\.)?tiyaso\.com$/i.test(trimmed)) {
      return 'https://tiyaso.com';
    }
    return trimmed;
  };

  const envClean = normalizeCanonicalOrigin(configuredSiteUrl ?? '');
  if (envClean && /^https?:\/\//i.test(envClean)) {
    return envClean;
  }
  const runtimeClean = normalizeCanonicalOrigin(runtimeOrigin ?? '');
  if (runtimeClean && /^https?:\/\//i.test(runtimeClean)) {
    return runtimeClean;
  }
  return 'https://tiyaso.com';
}

export function toAbsoluteUrl(baseUrl: string, pathOrUrl: string): string {
  if (!pathOrUrl) return baseUrl;
  if (/^https?:\/\//i.test(pathOrUrl) || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${baseUrl.replace(/\/+$/, '')}${normalized}`;
}

/**
 * Builds a clean WhatsApp click-to-chat URL from an Indian/international phone number.
 */
export function buildWhatsAppUrl(
  phoneNumber: string,
  prefillMessage: string
): string | null {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(prefillMessage)}`;
}

/**
 * Generates Schema.org FAQPage JSON-LD structured data for a service vertical's active FAQs.
 */
export function buildFaqPageJsonLd(
  faqs: FaqItem[],
  options: FaqSchemaOptions
): FaqPageJsonLd {
  const activeSorted = faqs
    .filter((item) => item.active && item.question.trim() && item.answer.trim())
    .sort((a, b) => a.order - b.order);

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    name: options.pageTitle,
    description: options.description,
    url: options.pageUrl,
    publisher: {
      '@type': 'Organization',
      name: options.providerName,
    },
    mainEntity: activeSorted.map((item) => ({
      '@type': 'Question',
      name: item.question.trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer.trim(),
      },
    })),
  };
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function stripSectionPrefix(value: string): string {
  return normalizeWhitespace(value.replace(/^[A-Z0-9]+[.)]\s+/i, ''));
}

function truncateAtWordBoundary(text: string, maxLength: number, suffix = ''): string {
  const cleaned = normalizeWhitespace(text);
  if (cleaned.length <= maxLength) return cleaned;
  const budget = Math.max(1, maxLength - suffix.length);
  const sliced = cleaned.slice(0, budget);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(budget * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[,:;&\-–—\s]+$/, '')}${suffix}`;
}

function extractShortBrand(brandName?: string): string {
  const cleaned = normalizeWhitespace(brandName || 'TiyaSo');
  if (!cleaned) return 'TiyaSo';
  if (cleaned.length <= 16) return cleaned;
  return cleaned.split(' ')[0] || 'TiyaSo';
}

function splitPhrases(text: string): string[] {
  return text
    .split(/[,|·•]+|\s+&\s+|\s+and\s+/i)
    .map((part) => stripSectionPrefix(part))
    .filter((part) => part.length >= 3);
}

function extractDistinctTopics(
  vertical: VerticalMeta,
  activeServices: ServiceItem[],
  activeFaqs: FaqItem[]
): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];

  const pushUnique = (raw: string) => {
    const cleaned = stripSectionPrefix(raw);
    if (!cleaned || cleaned.length < 3) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    topics.push(cleaned);
  };

  // Prioritize tagline phrases, active service sub-categories, highlights, service titles, and FAQ topics
  splitPhrases(vertical.tagline).forEach(pushUnique);

  const subCategories = new Set<string>();
  for (const svc of activeServices) {
    if (svc.subCategory) {
      subCategories.add(stripSectionPrefix(svc.subCategory));
    }
  }
  subCategories.forEach(pushUnique);

  vertical.highlights.forEach((h) => splitPhrases(h).forEach(pushUnique));
  activeServices.slice(0, 8).forEach((svc) => pushUnique(svc.title));
  activeFaqs.slice(0, 6).forEach((faq) => pushUnique(faq.topic));

  return topics;
}

/**
 * Automatically generates search-intent-aligned meta title (30–60 chars),
 * meta description (120–160 chars), and keyword list for a vertical landing
 * page directly from its live page content, active services, and FAQs.
 */
export function generateVerticalPageMeta(
  input: VerticalMetaGeneratorInput
): GeneratedVerticalMeta {
  const {
    vertical,
    services,
    faqs = [],
    brandName = 'TiyaSo Advisory Consultation',
    region = 'India',
    maxTitleLength = 60,
    maxDescriptionLength = 160,
  } = input;

  const activeServices = services
    .filter((s) => s.vertical === vertical.slug && s.active)
    .sort((a, b) => a.number - b.number);
  const activeFaqs = faqs
    .filter((f) => f.vertical === vertical.slug && f.active)
    .sort((a, b) => a.order - b.order);

  const serviceCount = activeServices.length;
  const shortBrand = extractShortBrand(brandName);
  const cleanTitle = normalizeWhitespace(vertical.title);
  const cleanShort = normalizeWhitespace(vertical.shortTitle || vertical.title);
  const cleanRegion = normalizeWhitespace(region);
  const allTopics = extractDistinctTopics(vertical, activeServices, activeFaqs);

  // Filter topics that add net-new terms not already duplicated in cleanShort/cleanTitle
  const titleLower = cleanTitle.toLowerCase();
  const shortLower = cleanShort.toLowerCase();
  const novelTopics = allTopics.filter((t) => {
    const tl = t.toLowerCase();
    return !titleLower.includes(tl) && !shortLower.includes(tl);
  });

  const primaryTopic = novelTopics[0] || allTopics[0] || '';
  const secondaryTopic = novelTopics[1] || allTopics[1] || '';
  const topicPair =
    primaryTopic && secondaryTopic
      ? `${primaryTopic} & ${secondaryTopic}`
      : primaryTopic;

  // Build prioritized title candidates and select the strongest one fitting within 30..maxTitleLength
  const minTitleLength = Math.min(30, maxTitleLength);
  const titleCandidates = [
    cleanRegion && primaryTopic
      ? `${cleanTitle} — ${primaryTopic} in ${cleanRegion} | ${shortBrand}`
      : '',
    cleanRegion && topicPair
      ? `${cleanShort}: ${topicPair} in ${cleanRegion} | ${shortBrand}`
      : '',
    cleanRegion
      ? `${cleanTitle} in ${cleanRegion} | ${shortBrand}`
      : '',
    topicPair ? `${cleanShort}: ${topicPair} | ${shortBrand}` : '',
    cleanRegion
      ? `${cleanShort} Consultants in ${cleanRegion} | ${shortBrand}`
      : '',
    `${cleanTitle} | ${shortBrand}`,
    `${cleanShort} Advisory | ${shortBrand}`,
  ]
    .map(normalizeWhitespace)
    .filter(Boolean);

  let title =
    titleCandidates.find(
      (candidate) =>
        candidate.length >= minTitleLength && candidate.length <= maxTitleLength
    ) ||
    titleCandidates.find((candidate) => candidate.length <= maxTitleLength) ||
    truncateAtWordBoundary(`${cleanTitle} | ${shortBrand}`, maxTitleLength);

  if (title.length > maxTitleLength) {
    const suffix = ` | ${shortBrand}`;
    const coreBudget = Math.max(12, maxTitleLength - suffix.length);
    title = `${truncateAtWordBoundary(cleanShort || cleanTitle, coreBudget)}${suffix}`;
  }

  // Build content-driven meta description (targeting 120..maxDescriptionLength chars)
  const regionClause = cleanRegion ? ` in ${cleanRegion}` : '';
  const countPrefix =
    serviceCount > 0
      ? `Explore ${serviceCount}+ ${cleanTitle} services${regionClause}`
      : `Explore ${cleanTitle} advisory services${regionClause}`;

  const rawSummary = normalizeWhitespace(
    vertical.description || vertical.aboutPractice || vertical.tagline
  ).replace(/\.+$/, '');

  // Pick concise, readable topic highlights from live services/highlights to enrich snippet
  const snippetTopics = (novelTopics.length > 0 ? novelTopics : allTopics)
    .filter((t) => t.length <= 36)
    .slice(0, 4);

  const ctaLong = `Book a consultation with ${shortBrand}.`;
  const ctaShort = `Consult ${shortBrand} today.`;

  const buildTopicBody = (items: string[]): string => {
    if (items.length === 0) return '';
    if (items.length === 1) return ` covering ${items[0].toLowerCase()}`;
    const head = items.slice(0, -1).join(', ');
    const last = items[items.length - 1];
    return ` covering ${head} & ${last}`;
  };

  const descriptionCandidates: string[] = [];

  // Prefer live topic-enriched descriptions reflecting current services & vertical focus
  for (let count = snippetTopics.length; count >= 1; count--) {
    const body = buildTopicBody(snippetTopics.slice(0, count));
    descriptionCandidates.push(`${countPrefix}${body}. ${ctaLong}`);
    descriptionCandidates.push(`${countPrefix}${body}. ${ctaShort}`);
  }

  // Fallback candidates grounded in vertical.description / aboutPractice
  if (rawSummary) {
    descriptionCandidates.push(`${countPrefix}: ${rawSummary}. ${ctaShort}`);
    descriptionCandidates.push(`${rawSummary}. ${ctaLong}`);
    descriptionCandidates.push(`${rawSummary}. ${ctaShort}`);
  }

  const minDescLength = Math.min(120, maxDescriptionLength);
  let description =
    descriptionCandidates.find(
      (candidate) =>
        candidate.length >= minDescLength &&
        candidate.length <= maxDescriptionLength
    ) ||
    descriptionCandidates.find(
      (candidate) =>
        candidate.length >= 90 && candidate.length <= maxDescriptionLength
    ) ||
    '';

  if (!description) {
    // Compose a cleanly bounded sentence from countPrefix + rawSummary + CTA
    const baseText = rawSummary
      ? `${countPrefix}: ${rawSummary}`
      : `${countPrefix} tailored for organizations and founders`;
    const ctaSuffix = `. ${ctaShort}`;
    const availableForBase = maxDescriptionLength - ctaSuffix.length;
    if (availableForBase >= 60) {
      description = `${truncateAtWordBoundary(baseText, availableForBase)}${ctaSuffix}`;
    } else {
      description = truncateAtWordBoundary(baseText, maxDescriptionLength, '.');
    }
  }

  // Ensure description reaches at least minDescLength when rich content is available
  if (description.length < minDescLength && rawSummary) {
    const extended = `${countPrefix}: ${rawSummary}. ${ctaShort}`;
    if (extended.length <= maxDescriptionLength) {
      description = extended;
    } else {
      const ctaSuffix = `. ${ctaShort}`;
      const budget = Math.max(60, maxDescriptionLength - ctaSuffix.length);
      description = `${truncateAtWordBoundary(`${countPrefix}: ${rawSummary}`, budget)}${ctaSuffix}`;
    }
  }

  // Build deduplicated high-intent keywords from vertical metadata, active services, and FAQs
  const keywordList: string[] = [];
  const seenKw = new Set<string>();
  const pushKw = (term: string) => {
    const cleaned = stripSectionPrefix(term);
    if (!cleaned || cleaned.length < 3 || cleaned.length > 64) return;
    const key = cleaned.toLowerCase();
    if (seenKw.has(key)) return;
    seenKw.add(key);
    keywordList.push(cleaned);
  };

  pushKw(cleanRegion ? `${cleanTitle} ${cleanRegion}` : cleanTitle);
  pushKw(cleanRegion ? `${cleanShort} Consultant ${cleanRegion}` : `${cleanShort} Consultant`);
  allTopics.slice(0, 10).forEach(pushKw);
  activeServices.slice(0, 6).forEach((s) => pushKw(s.title));
  activeFaqs.slice(0, 4).forEach((f) => pushKw(f.topic));
  pushKw(brandName);

  return {
    title,
    description,
    keywords: keywordList.slice(0, 14).join(', '),
    serviceCount,
    topTopics: snippetTopics,
  };
}

/**
 * Computes unique, search-intent-aligned on-page SEO metadata, canonical URL,
 * robots directive, Open Graph tags, and breadcrumbs for every route.
 */
export function buildPageSeoMeta(
  pathname: string,
  ctx: {
    siteConfig: SiteConfig;
    blogPosts: BlogPost[];
    services: ServiceItem[];
    faqs?: FaqItem[];
    baseUrl: string;
  }
): PageSeoMeta {
  const normalized = normalizePathname(pathname);
  const { siteConfig, blogPosts, services, faqs = [], baseUrl } = ctx;
  const brand = siteConfig.brandName || 'TiyaSo Advisory Consultation';
  const defaultOgImage = toAbsoluteUrl(baseUrl, siteConfig.logoDataUrl);
  const publishedPosts = blogPosts.filter((p) => p.published);
  const parsed = parseAppRoute(
    normalized,
    publishedPosts.map((p) => p.slug)
  );

  // 1. Admin Portal — explicitly noindex, nofollow
  if (parsed.kind === 'static' && parsed.staticRoute === '/admin') {
    return {
      title: `Admin Console | ${brand}`,
      description: `Private administrative dashboard for ${brand} (${siteConfig.poweredBy}).`,
      canonicalUrl: toAbsoluteUrl(baseUrl, '/admin'),
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultOgImage,
      ogLocale: 'en_IN',
      keywords: '',
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Admin Console', href: '/admin' },
      ],
    };
  }

  // 2. 404 Not Found — noindex, follow (never Soft 404)
  if (parsed.kind === 'not-found') {
    return {
      title: `Page Not Found (404) | ${brand}`,
      description: `The requested page could not be found on ${brand}. Explore our Business Growth, Play School Setup, Election Campaign, and NGO Growth advisory services.`,
      canonicalUrl: toAbsoluteUrl(baseUrl, normalized),
      robots: 'noindex, follow',
      ogType: 'website',
      ogImage: defaultOgImage,
      ogLocale: 'en_IN',
      keywords: '',
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Page Not Found', href: normalized },
      ],
    };
  }

  // 3. Individual Blog Article (/blog/:slug)
  if (parsed.kind === 'blog-post' && parsed.blogSlug) {
    const post = publishedPosts.find((p) => p.slug === parsed.blogSlug);
    if (post) {
      const seoTitle = post.seoTitle || `${post.title} | ${brand}`;
      const seoDescription =
        post.seoDescription ||
        `${post.excerpt.slice(0, 155)}${post.excerpt.length > 155 ? '...' : ''}`;
      return {
        title: seoTitle,
        description: seoDescription,
        canonicalUrl: toAbsoluteUrl(baseUrl, `/blog/${post.slug}`),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'article',
        ogImage: toAbsoluteUrl(baseUrl, post.coverImage),
        ogLocale: 'en_IN',
        keywords: `${post.category}, ${post.title}, TiyaSo Advisory Consultation, India Consulting`,
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'News & Blog', href: '/blog' },
          { label: post.title, href: `/blog/${post.slug}` },
        ],
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt,
        articleSection: post.category,
        articleAuthor: post.author,
      };
    }
  }

  // 4. Four Dedicated Service Vertical Landing Pages (auto-generated from live page content)
  if (
    parsed.kind === 'static' &&
    parsed.staticRoute &&
    parsed.staticRoute.startsWith('/services/')
  ) {
    const slug = parsed.staticRoute.replace('/services/', '') as VerticalSlug;
    const meta = VERTICALS[slug];
    if (meta) {
      const generated = generateVerticalPageMeta({
        vertical: meta,
        services,
        faqs,
        brandName: brand,
        region: 'India',
      });

      return {
        title: generated.title,
        description: generated.description,
        canonicalUrl: toAbsoluteUrl(baseUrl, `/services/${slug}`),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: toAbsoluteUrl(baseUrl, meta.heroImage),
        ogLocale: 'en_IN',
        keywords: generated.keywords,
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Our Services', href: '/services' },
          { label: meta.shortTitle, href: `/services/${slug}` },
        ],
      };
    }
  }

  // 5. Core Static Public Pages
  switch (parsed.staticRoute) {
    case '/about':
      return {
        title: `About TiyaSo Advisory Consultation | Tiyaso Pvt Ltd`,
        description:
          'Learn how TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) delivers business growth, play school setup, election strategy, and NGO CSR advisory across India.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/about'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'About TiyaSo Advisory Consultation, Tiyaso Pvt Ltd, Tiyaso Private Limited, CIN U70200DC2026PTC472567, Sudama Ankit Director, Business Consultancy India, NGO Consultant India, Multi-Vertical Advisory Firm Noida Delhi NCR',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'About Us', href: '/about' },
        ],
      };

    case '/services':
      return {
        title: `Consulting Services in India — 4 Verticals | TiyaSo`,
        description:
          'Explore 270+ consulting services across NGO Growth & CSR, Business Growth, GST/ITR/MCA, Play School Setup, and Election Campaign Management by TiyaSo.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/services'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'Consulting Services India, NGO Registration Consultant India, 12A 80G CSR-1 NGO Darpan E-Anudan, CSR Funding Consultant, Company Registration GST ITR MCA MSME, Business Growth Services, Play School Setup Consultant, Election Campaign Consulting India, Tiyaso Private Limited',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Our Services', href: '/services' },
        ],
      };

    case '/packages':
      return {
        title:
          siteConfig.packagesPageSeoTitle?.trim() ||
          'NGO, Business & Election Consulting Packages | TiyaSo',
        description:
          siteConfig.packagesPageSeoDescription?.trim() ||
          'Explore NGO Registration, 12A/80G/CSR-1, Business Registration, GST/ITR & Election Campaign consulting packages by TiyaSo Advisory Consultation.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/packages'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'New NGO Starter Package, NGO Booster Package, 12A 80G CSR-1 NGO Darpan E-Anudan Package, Business Starter Package India, Company Registration GST MSME Package, Business Address Delhi Mumbai Gurugram Noida, Election Campaign Packages, TiyaSo Advisory Consultation Packages, Tiyaso Private Limited',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Packages', href: '/packages' },
        ],
      };

    case '/shop':
      return {
        title: `Digital Shop — PDFs, Legal Documents & Software | TiyaSo`,
        description:
          'Buy ready-to-use NGO 12A/80G/CSR-1 PDF guides, Play School SOP & curriculum packs, MCA/GST legal documents, financial models, and School/NGO ERP software.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/shop'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: toAbsoluteUrl(
          baseUrl,
          '/src/assets/images/shop_hero_digital_1796963438740.jpg'
        ),
        ogLocale: 'en_IN',
        keywords:
          'TiyaSo Digital Shop, NGO 12A 80G CSR-1 PDF Kit, Play School SOP Curriculum Documents, Business Legal MCA Templates India, School NGO ERP Software, CSR Grant Proposal Templates, Financial Model Excel Templates India',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Digital Shop', href: '/shop' },
        ],
      };

    case '/services/digital-india':
      return {
        title: `Digital India — Complete Classroom, Studio & 3D Panel Setup | TiyaSo`,
        description:
          'Turnkey Digital India setups by TiyaSo Advisory: Digital Classroom, Video Conference Room, Online Teaching Studio, Digital Ad Boards, 3D Building Panels & Bulk Computer Lab Setup.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/services/digital-india'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: toAbsoluteUrl(baseUrl, '/assets/aistudio/1_-Tiyaso_638ae180.jpg'),
        ogLocale: 'en_IN',
        keywords:
          'Digital Classroom Setup India, Smart Board Installation School College Coaching, Video Conference Room Setup, Online Teaching Studio Setup, Digital Advertising Board Kiosk, 3D LED Advertisement Panel Building, Bulk Computer Setup School College Office Training Center, TiyaSo Digital India',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Our Services', href: '/services' },
          { label: 'Digital India', href: '/services/digital-india' },
        ],
      };

    case '/blog':
      return {
        title: `Advisory Insights, CSR & Compliance Guides | TiyaSo`,
        description:
          'Read practical playbooks on 12A/80G/CSR-1 NGO funding, MSME franchising, Montessori play school setup, and MCC-compliant election surveys in India.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/blog'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'Business Consulting Blog India, NGO CSR-1 12A 80G Guide, Preschool Setup Guide, Election Campaign Strategy Insights',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'News & Blog', href: '/blog' },
        ],
      };

    case '/contact': {
      const contactGeo = extractGeoMetaFromAddress(siteConfig.officeAddress);
      const cityLabel = contactGeo.city || 'New Delhi';
      return {
        title: `Contact TiyaSo Advisory | Book Consultation in India`,
        description:
          `Contact TiyaSo Advisory Consultation in ${cityLabel} & across India for NGO CSR & Grants, Business Growth, Play School Setup, or Election Campaign advisory.`,
        canonicalUrl: toAbsoluteUrl(baseUrl, '/contact'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          `Contact TiyaSo Advisory, Business Consultant ${cityLabel}, Book Consulting Appointment India, NGO CSR Desk Contact, Tiyaso Private Limited`,
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Contact Us', href: '/contact' },
        ],
      };
    }

    case '/privacy-policy':
      return {
        title: `Privacy Policy | ${brand}`,
        description:
          'Read how TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) collects, protects, uses, and retains consultation enquiries and personal information on tiyaso.com.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/privacy-policy'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'TiyaSo Privacy Policy, Tiyaso Pvt Ltd Data Protection, Consultation Confidentiality Policy India',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Privacy Policy', href: '/privacy-policy' },
        ],
      };

    case '/terms-and-conditions':
      return {
        title: `Terms & Conditions | ${brand}`,
        description:
          'Review the Terms and Conditions governing use of tiyaso.com, advisory consultations, engagement proposals, and consulting services by Tiyaso Pvt Ltd.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/terms-and-conditions'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'TiyaSo Terms and Conditions, Tiyaso Pvt Ltd Consulting Terms, Advisory Engagement Policy India',
        breadcrumbs: [
          { label: 'Home', href: '/' },
          { label: 'Terms & Conditions', href: '/terms-and-conditions' },
        ],
      };

    case '/':
    default:
      return {
        title: `TiyaSo Advisory — NGO, Business, Play School & Election`,
        description:
          'TiyaSo Advisory (Tiyaso Pvt Ltd) offers 4 consulting services in India: NGO Growth & CSR, Business Growth, Play School Setup & Election Campaign Consulting.',
        canonicalUrl: toAbsoluteUrl(baseUrl, '/'),
        robots: PUBLIC_ROBOTS_DIRECTIVE,
        ogType: 'website',
        ogImage: defaultOgImage,
        ogLocale: 'en_IN',
        keywords:
          'TiyaSo, TiyaSo Advisory Consultation, Tiyaso Pvt Ltd, Tiyaso Private Limited, NGO Registration Consultant India, 12A 80G CSR-1 Registration, NGO Darpan E-Anudan, CSR Funding Consultant India, Company Registration GST ITR MCA MSME Consultant, Business Growth Consultant India, Play School Setup Consultant, Montessori Preschool Franchise India, Election Campaign Management India, Political Consulting India, Noida Delhi NCR Pan-India Advisory',
        breadcrumbs: [{ label: 'Home', href: '/' }],
      };
  }
}

export interface HomepageFaqEntry {
  question: string;
  answer: string;
}

/**
 * Builds authoritative homepage FAQs dynamically from live `siteConfig` (Contact Us)
 * so both Schema.org FAQPage JSON-LD and zero-JS semantic HTML always reflect the
 * latest office address, regional offices, phone, and email configured by the admin.
 */
export function buildHomepageCoreFaqs(
  siteConfig?: Pick<SiteConfig, 'officeAddress' | 'contactPhone' | 'contactEmail' | 'regionalOffices'>
): HomepageFaqEntry[] {
  const officeAddress = (siteConfig?.officeAddress || DEFAULT_SITE_CONFIG.officeAddress).trim();
  const contactPhone = (siteConfig?.contactPhone || DEFAULT_SITE_CONFIG.contactPhone).trim();
  const contactEmail = (siteConfig?.contactEmail || DEFAULT_SITE_CONFIG.contactEmail).trim();
  const regionalOffices = (siteConfig?.regionalOffices || '').trim();
  const regionalClause = regionalOffices ? ` with regional presence across ${regionalOffices}` : '';

  return [
    {
      question: 'What services does TiyaSo Advisory Consultation (Tiyaso Private Limited) offer in India?',
      answer:
        'TiyaSo Advisory Consultation, operated by Tiyaso Pvt Ltd (Tiyaso Private Limited, CIN: U70200DC2026PTC472567), delivers 270+ structured consulting services across four core verticals in India: NGO Growth & CSR Funding, Business Growth & Tax/MCA Compliance, Play School & Montessori Setup, and Election Campaign & Political Consulting.',
    },
    {
      question: 'How does TiyaSo help with NGO Registration, 12A, 80G, NGO Darpan, E-Anudan, and CSR-1 in India?',
      answer:
        'TiyaSo provides end-to-end NGO Growth & Development consulting including Trust, Society, and Section 8 registration, NGO PAN & TAN, NITI Aayog NGO Darpan, Income Tax 12A & 80G approvals, E-Anudan onboarding, MCA Form CSR-1 registration, FCRA documentation, annual audit/ITR-7 filings, DPR proposal writing, and CSR & government grant applications.',
    },
    {
      question: 'What Business Registration, GST, ITR, and MSME consulting services are available at TiyaSo?',
      answer:
        'TiyaSo Business Growth & Development covers Private Limited, LLP, OPC, and Partnership incorporation, MOA/AOA/DSC, PAN/TAN, GST registration and return filings, Income Tax (ITR-1 to ITR-6), TDS/TCS, MCA/ROC compliance, MSME Udyam, Startup India DPIIT, ISO, Trademark, FSSAI, IEC, GeM, ONDC, branding, website setup, and franchise advisory.',
    },
    {
      question: 'Does TiyaSo provide turnkey Play School Setup and Election Campaign Management consulting?',
      answer:
        'Yes. TiyaSo offers complete Play School Setup & Development consulting (40 services covering Montessori interiors, NEP-aligned curriculum, teacher training, ERP, and admissions marketing) as well as MCC-compliant Election Campaign & Political Consulting (42 services covering constituency surveys, booth management, manifesto drafting, and candidate branding).',
    },
    {
      question: 'How can I contact TiyaSo Advisory Consultation and which cities do you serve?',
      answer:
        `TiyaSo Advisory Consultation operates from ${officeAddress}${regionalClause}, serving founders, NGOs, schools, and public leaders across all Indian states through 99% online remote consultation in English and Hindi. Reach our advisory desk at ${contactPhone} or ${contactEmail}.`,
    },
  ];
}

export const HOMEPAGE_CORE_FAQS: readonly HomepageFaqEntry[] = buildHomepageCoreFaqs();

/**
 * Validates that a social or external entity URL points to an actual profile/page
 * (not a bare platform homepage like `https://x.com` or a malformed hostname like `https://linkedin./user`)
 * so Schema.org `sameAs` never poisons Google's Knowledge Graph entity resolution.
 */
export function isVerifiedEntityProfileUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    // Reject hostnames without a valid TLD (e.g., "linkedin." or "localhost")
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host)) {
      return false;
    }
    const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, '');
    const socialRootHosts = new Set([
      'linkedin.com',
      'x.com',
      'twitter.com',
      'facebook.com',
      'instagram.com',
      'youtube.com',
      'youtu.be',
      'threads.net',
    ]);
    if (socialRootHosts.has(host) && cleanPath.length < 2) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts structured geo meta tags (ISO 3166-2 India region + city placename)
 * dynamically from the live office address configured in Contact Us / Site Settings.
 */
export function extractGeoMetaFromAddress(officeAddress: string): {
  city: string;
  region: string;
  geoRegion: string;
  geoPlacename: string;
  postalCode?: string;
} {
  const addr = (officeAddress || '').trim();
  const pinMatch = addr.match(/\b(\d{6})\b/);
  const postalCode = pinMatch ? pinMatch[1] : undefined;

  const cityRules: Array<{ pattern: RegExp; city: string; region: string; geoRegion: string }> = [
    { pattern: /\bnew delhi\b/i, city: 'New Delhi', region: 'Delhi', geoRegion: 'IN-DL' },
    { pattern: /\bdelhi\b/i, city: 'New Delhi', region: 'Delhi', geoRegion: 'IN-DL' },
    { pattern: /\bnoida\b/i, city: 'Noida', region: 'Uttar Pradesh', geoRegion: 'IN-UP' },
    { pattern: /\bgurugram\b|\bgurgaon\b/i, city: 'Gurugram', region: 'Haryana', geoRegion: 'IN-HR' },
    { pattern: /\bmumbai\b/i, city: 'Mumbai', region: 'Maharashtra', geoRegion: 'IN-MH' },
    { pattern: /\bbengaluru\b|\bbangalore\b/i, city: 'Bengaluru', region: 'Karnataka', geoRegion: 'IN-KA' },
    { pattern: /\bjaipur\b/i, city: 'Jaipur', region: 'Rajasthan', geoRegion: 'IN-RJ' },
    { pattern: /\blucknow\b/i, city: 'Lucknow', region: 'Uttar Pradesh', geoRegion: 'IN-UP' },
    { pattern: /\bgaya\b|\bpatna\b|\bbihar\b/i, city: 'Patna', region: 'Bihar', geoRegion: 'IN-BR' },
    { pattern: /\branchi\b|\bjharkhand\b/i, city: 'Ranchi', region: 'Jharkhand', geoRegion: 'IN-JH' },
  ];

  for (const rule of cityRules) {
    if (rule.pattern.test(addr)) {
      return {
        city: rule.city,
        region: rule.region,
        geoRegion: rule.geoRegion,
        geoPlacename: `${rule.city}, India`,
        postalCode,
      };
    }
  }

  return {
    city: 'New Delhi',
    region: 'Delhi',
    geoRegion: 'IN-DL',
    geoPlacename: 'New Delhi, India',
    postalCode,
  };
}

/**
 * Parses a verified office address string into a structured Schema.org PostalAddress
 * dynamically from live `siteConfig.officeAddress`.
 */
export function buildPostalAddress(officeAddress: string): Record<string, string> {
  const cleanAddr = (officeAddress || '').trim();
  const geo = extractGeoMetaFromAddress(cleanAddr);
  const addr: Record<string, string> = {
    '@type': 'PostalAddress',
    streetAddress: cleanAddr,
    addressLocality: geo.city,
    addressRegion: geo.region,
    addressCountry: 'IN',
  };
  if (geo.postalCode) addr.postalCode = geo.postalCode;
  return addr;
}

/**
 * Generates a unified, de-duplicated Schema.org @graph JSON-LD payload for any route.
 * Strictly matches visible content and never fabricates ratings, reviews, or addresses.
 */
export function buildStructuredDataGraph(
  pathname: string,
  ctx: {
    siteConfig: SiteConfig;
    services: ServiceItem[];
    faqs: FaqItem[];
    blogPosts: BlogPost[];
    packages?: AdvisoryPackage[];
    packageCategories?: PackageCategory[];
    digitalProducts?: DigitalProduct[];
    baseUrl: string;
    gbpProfileUrl?: string;
  }
): Record<string, unknown> {
  const {
    siteConfig,
    services,
    faqs,
    blogPosts,
    packages = [],
    packageCategories = [],
    digitalProducts = [],
    baseUrl,
    gbpProfileUrl,
  } = ctx;
  const meta = buildPageSeoMeta(pathname, {
    siteConfig,
    blogPosts,
    services,
    faqs,
    baseUrl,
  });

  const orgId = `${baseUrl}/#organization`;
  const directorId = `${baseUrl}/#director-sudama-ankit`;
  const websiteId = `${baseUrl}/#website`;
  const pageId = `${meta.canonicalUrl}#webpage`;

  const sameAs = [
    siteConfig.linkedinUrl,
    siteConfig.twitterUrl,
    siteConfig.facebookUrl,
    siteConfig.instagramUrl,
    siteConfig.youtubeUrl,
    gbpProfileUrl,
  ].filter((u): u is string => isVerifiedEntityProfileUrl(u));

  const directorPersonNode: Record<string, unknown> = {
    '@type': 'Person',
    '@id': directorId,
    name: TIYASO_DIRECTOR_NAME,
    alternateName: ['Sudama', 'Sudama Kumar', 'Ankit'],
    jobTitle: TIYASO_DIRECTOR_ROLE,
    image: toAbsoluteUrl(baseUrl, TIYASO_DIRECTOR_PORTRAIT),
    url: toAbsoluteUrl(baseUrl, '/about'),
    worksFor: { '@id': orgId },
    knowsAbout: [
      'NGO Registration, 12A, 80G, NGO Darpan, E-Anudan, CSR-1 & CSR Funding in India',
      'Indian Startup, Company Registration, MSME, GST, ITR & MCA/ROC Corporate Structuring',
      'Montessori Play School Setup & Early Childhood Franchising in India',
      'Constituency Research, Booth Management & Election Campaign Consulting India',
    ],
  };

  const organizationNode: Record<string, unknown> = {
    '@type': ['Organization', 'ProfessionalService'],
    '@id': orgId,
    name: siteConfig.brandName,
    alternateName: [
      'TiyaSo',
      'TiyaSo Advisory',
      'TiyaSo Advisory Consultation',
      'Tiyaso Pvt Ltd',
      'Tiyaso Private Limited',
    ],
    legalName: 'Tiyaso Private Limited',
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'CIN',
      name: 'Corporate Identification Number (MCA, India)',
      value: TIYASO_CIN,
    },
    founder: { '@id': directorId },
    employee: { '@id': directorId },
    url: baseUrl,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(baseUrl, siteConfig.logoDataUrl),
    },
    image: toAbsoluteUrl(baseUrl, siteConfig.logoDataUrl),
    description: siteConfig.footerTagline,
    email: siteConfig.contactEmail,
    telephone: siteConfig.contactPhone,
    address: buildPostalAddress(siteConfig.officeAddress),
    areaServed: [
      { '@type': 'Country', name: 'India' },
      { '@type': 'City', name: 'New Delhi' },
      { '@type': 'City', name: 'Noida' },
      { '@type': 'City', name: 'Gurugram' },
      { '@type': 'City', name: 'Mumbai' },
      { '@type': 'City', name: 'Lucknow' },
      { '@type': 'City', name: 'Bengaluru' },
      { '@type': 'City', name: 'Jaipur' },
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '10:00',
        closes: '18:30',
      },
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer consultation',
        telephone: siteConfig.contactPhone,
        email: siteConfig.contactEmail,
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
      ...(siteConfig.whatsappNumber &&
      siteConfig.whatsappNumber.replace(/\D/g, '') !== siteConfig.contactPhone.replace(/\D/g, '')
        ? [
            {
              '@type': 'ContactPoint',
              contactType: 'WhatsApp advisory desk',
              telephone: siteConfig.whatsappNumber,
              email: siteConfig.contactEmail,
              areaServed: 'IN',
              availableLanguage: ['English', 'Hindi'],
            },
          ]
        : []),
    ],
    knowsAbout: [
      'NGO Registration India (Trust, Society, Section 8 Company)',
      'NGO 12A & 80G Tax Exemption, NITI Aayog NGO Darpan, E-Anudan, MCA CSR-1 & FCRA Registration',
      'Corporate CSR Funding Proposals, DPR Writing & Government Grant Applications',
      'Business Growth & Development Consulting in India',
      'Company Registration (Private Limited, LLP, OPC, Partnership), MOA, AOA & DSC',
      'GST Registration, GST Return Filings, ITC Reconciliation, GST Appeals & Income Tax (ITR-1 to ITR-7)',
      'MCA/ROC Annual Compliance, Statutory Audit & Accounting Advisory',
      'ISO 9001/14001/22001/27001/45001, Trademark, FSSAI, IEC, GeM, ONDC & EPF/ESI Licensing',
      'MSME Udyam, Startup India DPIIT, CMA Reports & Franchise Development Advisory',
      'Play School Setup, Montessori Preschool Franchise, NEP Curriculum & Admissions Growth',
      'Election Campaign Management, Constituency Surveys, Booth Management & Political Consulting India',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'TiyaSo Advisory Consultation — Core Practice Verticals',
      itemListElement: [
        VERTICALS['ngo-growth'],
        VERTICALS['business-growth'],
        VERTICALS['play-school'],
        VERTICALS['election-campaign'],
      ].map((v, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Service',
          name: v.title,
          description: v.description,
          url: toAbsoluteUrl(baseUrl, `/services/${v.slug}`),
        },
      })),
    },
  };

  if (sameAs.length > 0) {
    organizationNode.sameAs = sameAs;
  }

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: baseUrl,
    name: siteConfig.brandName,
    publisher: { '@id': orgId },
    inLanguage: 'en-IN',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/services?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const normalized = normalizePathname(pathname);
  const publishedPosts = blogPosts.filter((p) => p.published);
  const parsed = parseAppRoute(
    normalized,
    publishedPosts.map((p) => p.slug)
  );

  // Determine WebPage subtype
  let webPageType: string = 'WebPage';
  if (parsed.kind === 'static') {
    if (parsed.staticRoute === '/about') webPageType = 'AboutPage';
    else if (parsed.staticRoute === '/contact') webPageType = 'ContactPage';
    else if (
      parsed.staticRoute === '/services' ||
      parsed.staticRoute === '/services/digital-india' ||
      parsed.staticRoute === '/packages' ||
      parsed.staticRoute === '/shop' ||
      parsed.staticRoute === '/blog'
    ) {
      webPageType = 'CollectionPage';
    }
  }

  const webPageNode: Record<string, unknown> = {
    '@type': webPageType,
    '@id': pageId,
    url: meta.canonicalUrl,
    name: meta.title,
    description: meta.description,
    isPartOf: { '@id': websiteId },
    about: { '@id': orgId },
    inLanguage: 'en-IN',
    ...(parsed.kind === 'static' && parsed.staticRoute === '/about'
      ? { mainEntity: { '@id': directorId } }
      : {}),
    ...(parsed.kind === 'blog-post' ||
    (parsed.kind === 'static' &&
      parsed.staticRoute &&
      parsed.staticRoute.startsWith('/services/'))
      ? {
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1', 'header p', 'blockquote'],
          },
        }
      : {}),
  };

  const graph: Record<string, unknown>[] = [
    organizationNode,
    directorPersonNode,
    websiteNode,
    webPageNode,
  ];

  // Homepage 4-Service SiteNavigationElement & ItemList + FAQPage for Google Rich Results & AI Search
  if (parsed.kind === 'static' && parsed.staticRoute === '/') {
    const coreVerticals = [
      VERTICALS['ngo-growth'],
      VERTICALS['business-growth'],
      VERTICALS['play-school'],
      VERTICALS['election-campaign'],
    ];
    graph.push({
      '@type': 'ItemList',
      '@id': `${baseUrl}/#core-services`,
      name: 'TiyaSo Advisory — 4 Core Consulting Services in India',
      numberOfItems: coreVerticals.length,
      itemListElement: coreVerticals.map((v, idx) => ({
        '@type': 'SiteNavigationElement',
        position: idx + 1,
        name: v.title,
        description: v.description,
        url: toAbsoluteUrl(baseUrl, `/services/${v.slug}`),
      })),
    });

    const dynamicHomeFaqs = buildHomepageCoreFaqs(siteConfig);
    graph.push({
      '@type': 'FAQPage',
      '@id': `${baseUrl}/#faq`,
      name: 'TiyaSo Advisory Consultation — Frequently Asked Questions',
      url: meta.canonicalUrl,
      publisher: { '@id': orgId },
      mainEntity: dynamicHomeFaqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  // BreadcrumbList for all inner pages
  if (meta.breadcrumbs.length > 1) {
    const breadcrumbId = `${meta.canonicalUrl}#breadcrumb`;
    webPageNode.breadcrumb = { '@id': breadcrumbId };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: meta.breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.label,
        item: toAbsoluteUrl(baseUrl, crumb.href),
      })),
    });
  }

  // Service + OfferCatalog + FAQPage on each of the 4 Vertical Landing Pages
  if (
    parsed.kind === 'static' &&
    parsed.staticRoute &&
    parsed.staticRoute.startsWith('/services/')
  ) {
    const slug = parsed.staticRoute.replace('/services/', '') as VerticalSlug;
    const verticalMeta = VERTICALS[slug];
    if (verticalMeta) {
      const verticalServices = services
        .filter((s) => s.vertical === slug && s.active)
        .sort((a, b) => a.number - b.number);

      graph.push({
        '@type': 'Service',
        '@id': `${meta.canonicalUrl}#service`,
        name: verticalMeta.title,
        serviceType: verticalMeta.tagline,
        description: verticalMeta.description,
        url: meta.canonicalUrl,
        image: toAbsoluteUrl(baseUrl, verticalMeta.heroImage),
        provider: { '@id': orgId },
        areaServed: {
          '@type': 'Country',
          name: 'India',
        },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `${verticalMeta.title} — Service Catalog`,
          itemListElement: verticalServices.slice(0, 25).map((svc, idx) => ({
            '@type': 'Offer',
            position: idx + 1,
            itemOffered: {
              '@type': 'Service',
              name: svc.title,
              description: svc.summary,
            },
          })),
        },
      });

      const verticalFaqs = filterFaqs(faqs, slug, 'all', '');
      if (verticalFaqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${meta.canonicalUrl}#faq`,
          name: `${verticalMeta.title} — Frequently Asked Questions`,
          description: verticalMeta.description,
          url: meta.canonicalUrl,
          publisher: { '@id': orgId },
          mainEntity: verticalFaqs.map((item) => ({
            '@type': 'Question',
            name: item.question.trim(),
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer.trim(),
            },
          })),
        });
      }

      // HowTo Structured Data for step-by-step Google Rich Results & AI Search Answers
      if (slug === 'ngo-growth') {
        graph.push({
          '@type': 'HowTo',
          '@id': `${meta.canonicalUrl}#howto`,
          name: 'How to Register an NGO and Unlock CSR Funding in India',
          description:
            'Step-by-step statutory roadmap from Trust, Society, or Section 8 incorporation to 12A, 80G, DARPAN, MCA CSR-1, and corporate CSR proposals.',
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Incorporate Legal Entity (Trust, Society, or Section 8)',
              text: 'Choose the right nonprofit structure, draft the Trust Deed or MoA/AoA aligned with Schedule VII, and obtain NGO PAN and bank account.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Register on NITI Aayog NGO DARPAN',
              text: 'Complete NGO DARPAN portal registration to obtain your Unique ID required for government grants and institutional credibility.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Obtain Income Tax 12A & 80G Approvals',
              text: 'File Form 10A/10AB for 12A tax exemption and 80G donor deduction certification along with ITR-7 annual compliance.',
            },
            {
              '@type': 'HowToStep',
              position: 4,
              name: 'Complete MCA Form CSR-1 Registration',
              text: 'Register with the Ministry of Corporate Affairs (Form CSR-1) to become eligible for Section 135 corporate CSR implementation funding.',
            },
            {
              '@type': 'HowToStep',
              position: 5,
              name: 'Submit Bankable DPR & CSR Proposals',
              text: 'Prepare outcome-based Detailed Project Reports (DPR), budgets, and utilization frameworks for corporate CSR boards and E-Anudaan grants.',
            },
          ],
        });
      } else if (slug === 'business-growth') {
        graph.push({
          '@type': 'HowTo',
          '@id': `${meta.canonicalUrl}#howto`,
          name: 'How to Register and Scale a Compliant Business or Startup in India',
          description:
            'Structured launch and compliance roadmap covering entity incorporation, GST, MSME Udyam, Income Tax, ISO, Trademark, and funding readiness.',
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Select & Register Entity (Pvt Ltd, LLP, OPC, or Partnership)',
              text: 'Reserve company name via MCA RUN, complete DSC/DIN KYC, and obtain Certificate of Incorporation, PAN, and TAN.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Activate GST, MSME Udyam & Startup India DPIIT',
              text: 'Complete GST registration, Udyam MSME certificate, and DPIIT Startup India recognition for tax and tender eligibility.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Secure Core Licenses & Intellectual Property',
              text: 'Apply for Trademark protection, ISO 9001/27001/22001 certifications, FSSAI, IEC, Shop Act, GeM, or ONDC onboarding as applicable.',
            },
            {
              '@type': 'HowToStep',
              position: 4,
              name: 'Maintain Monthly GST, Quarterly TDS & Annual ITR/ROC Filings',
              text: 'File GSTR-1/GSTR-3B, quarterly TDS/TCS, ITR-1 to ITR-6, and MCA AOC-4/MGT-7 returns with CA-certified financial statements.',
            },
            {
              '@type': 'HowToStep',
              position: 5,
              name: 'Scale With Bankable CMA Reports, Pitch Decks & Franchise SOPs',
              text: 'Prepare CMA/DSCR bank loan reports, investor pitch decks, digital lead funnels, and franchise expansion manuals.',
            },
          ],
        });
      }
    }
  }

  // Services Hub OfferCatalog linking all 4 verticals
  if (parsed.kind === 'static' && parsed.staticRoute === '/services') {
    graph.push({
      '@type': 'OfferCatalog',
      '@id': `${meta.canonicalUrl}#catalog`,
      name: 'TiyaSo Advisory Consultation — Four Business Verticals',
      provider: { '@id': orgId },
      itemListElement: VERTICAL_LIST.map((v, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Service',
          name: v.title,
          description: v.description,
          url: toAbsoluteUrl(baseUrl, `/services/${v.slug}`),
        },
      })),
    });
  }

  // Consulting Packages Catalog on /packages (never fabricates ratings or prices)
  if (parsed.kind === 'static' && parsed.staticRoute === '/packages') {
    const activeCatIds = new Set(
      packageCategories.filter((c) => c.isActive).map((c) => c.id)
    );
    const publishedPkgs = packages
      .filter(
        (p) =>
          p.isPublished &&
          p.isActive &&
          (activeCatIds.size === 0 || activeCatIds.has(p.categoryId))
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);

    graph.push({
      '@type': 'ItemList',
      '@id': `${meta.canonicalUrl}#packages`,
      name: 'TiyaSo Advisory Consultation — Consulting Packages',
      numberOfItems: publishedPkgs.length,
      itemListElement: publishedPkgs.map((pkg, idx) => {
        const hasFixedPrice =
          pkg.pricingType !== 'contact' &&
          typeof pkg.price === 'number' &&
          Number.isFinite(pkg.price) &&
          pkg.price > 0;

        const serviceNode: Record<string, unknown> = {
          '@type': 'Service',
          name: pkg.name,
          description: pkg.shortDescription,
          provider: { '@id': orgId },
          areaServed: {
            '@type': 'Country',
            name: 'India',
          },
          url: `${meta.canonicalUrl}#packages-${pkg.categoryId}`,
        };

        if (hasFixedPrice) {
          serviceNode.offers = {
            '@type': 'Offer',
            price: pkg.price,
            priceCurrency: pkg.currency || 'INR',
            availability: 'https://schema.org/InStock',
          };
        }

        return {
          '@type': 'ListItem',
          position: idx + 1,
          item: serviceNode,
        };
      }),
    });
  }

  // Digital Shop Products ItemList on /shop
  if (parsed.kind === 'static' && parsed.staticRoute === '/shop') {
    const publishedDigital = digitalProducts
      .filter((p) => p.isPublished && p.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    graph.push({
      '@type': 'ItemList',
      '@id': `${meta.canonicalUrl}#digital-products`,
      name: 'TiyaSo Advisory Consultation — Digital Products Store',
      numberOfItems: publishedDigital.length,
      itemListElement: publishedDigital.map((product, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': product.category === 'software' ? 'SoftwareApplication' : 'Product',
          name: product.title,
          description: product.shortDescription,
          category: product.category,
          ...(product.coverImage
            ? { image: toAbsoluteUrl(baseUrl, product.coverImage) }
            : {}),
          brand: { '@id': orgId },
          offers: {
            '@type': 'Offer',
            price: product.price,
            priceCurrency: product.currency || 'INR',
            availability: 'https://schema.org/InStock',
            url: `${meta.canonicalUrl}#${product.slug}`,
          },
        },
      })),
    });
  }

  // BlogPosting + Person + optional Article FAQPage on /blog/:slug
  if (parsed.kind === 'blog-post' && parsed.blogSlug) {
    const post = publishedPosts.find((p) => p.slug === parsed.blogSlug);
    if (post) {
      const authorName = post.author.split(',')[0].trim();
      graph.push({
        '@type': 'BlogPosting',
        '@id': `${meta.canonicalUrl}#article`,
        mainEntityOfPage: { '@id': pageId },
        headline: post.title,
        description: post.excerpt,
        image: toAbsoluteUrl(baseUrl, post.coverImage),
        articleSection: post.category,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        inLanguage: 'en-IN',
        author: {
          '@type': 'Person',
          name: authorName,
          ...(post.authorRole ? { jobTitle: post.authorRole } : {}),
        },
        publisher: { '@id': orgId },
      });

      if (post.faqs && post.faqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${meta.canonicalUrl}#faq`,
          url: meta.canonicalUrl,
          publisher: { '@id': orgId },
          mainEntity: post.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question.trim(),
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer.trim(),
            },
          })),
        });
      }
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Generates an XML sitemap string for all canonical, indexable public pages
 * and published blog articles (explicitly excluding /admin and draft/private routes).
 */
export function buildSitemapXml(
  baseUrl: string,
  blogPosts: BlogPost[],
  defaultLastMod: string = '2026-11-26'
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const staticEntries: Array<{ path: string; priority: string; changefreq: string }> = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/about', priority: '0.8', changefreq: 'monthly' },
    { path: '/services', priority: '0.9', changefreq: 'weekly' },
    { path: '/packages', priority: '0.9', changefreq: 'weekly' },
    { path: '/shop', priority: '0.9', changefreq: 'weekly' },
    { path: '/services/business-growth', priority: '0.9', changefreq: 'weekly' },
    { path: '/services/play-school', priority: '0.9', changefreq: 'weekly' },
    { path: '/services/election-campaign', priority: '0.9', changefreq: 'weekly' },
    { path: '/services/ngo-growth', priority: '0.9', changefreq: 'weekly' },
    { path: '/services/digital-india', priority: '0.9', changefreq: 'weekly' },
    { path: '/blog', priority: '0.8', changefreq: 'weekly' },
    { path: '/contact', priority: '0.8', changefreq: 'monthly' },
    { path: '/privacy-policy', priority: '0.5', changefreq: 'yearly' },
    { path: '/terms-and-conditions', priority: '0.5', changefreq: 'yearly' },
  ];

  const published = blogPosts.filter((p) => p.published && p.slug.trim());
  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const urls = [
    ...staticEntries.map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(`${cleanBase}${e.path}`)}</loc>\n    <lastmod>${defaultLastMod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    ),
    ...published.map((p) => {
      const mod = (p.updatedAt || p.publishedAt || defaultLastMod).slice(0, 10);
      return `  <url>\n    <loc>${escapeXml(`${cleanBase}/blog/${p.slug}`)}</loc>\n    <lastmod>${escapeXml(mod)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
}

/**
 * Serializes JSON-LD safely, neutralizing '<' so user/admin strings cannot break out of a <script> tag.
 */
export function serializeJsonLdSafe(schema: unknown): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}

/**
 * Pure deterministic FAQ filtering by vertical, topic tab, and free-text keyword query.
 */
export function filterFaqs(
  faqs: FaqItem[],
  vertical: VerticalSlug,
  selectedTopic: string,
  query: string
): FaqItem[] {
  const q = query.trim().toLowerCase();
  return faqs
    .filter((item) => item.vertical === vertical && item.active)
    .filter((item) => selectedTopic === 'all' || item.topic === selectedTopic)
    .filter((item) => {
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.order - b.order);
}

/**
 * Validates admin FAQ creation inputs synchronized with firebase-blueprint.json limits.
 */
export function validateFaqInput(input: {
  topic: string;
  question: string;
  answer: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const topic = input.topic.trim();
  const question = input.question.trim();
  const answer = input.answer.trim();

  if (topic.length < 2 || topic.length > 80) {
    errors.topic = 'Topic must be between 2 and 80 characters.';
  }
  if (question.length < 8 || question.length > 260) {
    errors.question = 'Question must be between 8 and 260 characters.';
  }
  if (answer.length < 20 || answer.length > 2000) {
    errors.answer = 'Answer must be between 20 and 2,000 characters.';
  }

  return errors;
}
