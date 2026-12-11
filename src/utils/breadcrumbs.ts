import { VERTICALS } from '../data/catalog';
import type { BlogPost, VerticalSlug } from '../types/advisory';
import { normalizePathname, parseAppRoute, type BreadcrumbItem } from './seo';

export interface ResolveBreadcrumbsOptions {
  /** Published or draft blog posts used to resolve human-readable article titles for /blog/:slug. */
  blogPosts?: BlogPost[];
  /** Explicit not-found override (e.g., from AdvisoryContext). */
  isNotFound?: boolean;
  /** Whether to hide breadcrumbs on private admin routes (defaults to true). */
  hideOnAdmin?: boolean;
}

const STATIC_SEGMENT_LABELS: Record<string, string> = {
  about: 'About Us',
  services: 'Our Services',
  packages: 'Packages',
  shop: 'Digital Shop',
  blog: 'News & Blog',
  contact: 'Contact Us',
  'privacy-policy': 'Privacy Policy',
  'terms-and-conditions': 'Terms & Conditions',
  admin: 'Admin Console',
};

const KNOWN_ACRONYMS: Record<string, string> = {
  ngo: 'NGO',
  csr: 'CSR',
  seo: 'SEO',
  faq: 'FAQ',
  msme: 'MSME',
  dpr: 'DPR',
  roi: 'ROI',
  iso: 'ISO',
  mca: 'MCA',
};

/**
 * Converts a URL path segment (e.g. "business-growth" or "ngo-csr-advisory")
 * into a clean, readable title-case label when no static/CMS label exists.
 */
export function humanizePathSegment(segment: string): string {
  const decoded = (() => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  })();

  const words = decoded
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean);

  if (words.length === 0) return '';

  return words
    .map((word) => {
      const lower = word.toLowerCase();
      if (KNOWN_ACRONYMS[lower]) return KNOWN_ACRONYMS[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/**
 * Returns true when breadcrumb navigation should be visible for the given pathname.
 * Root ('/') and private '/admin' routes do not display public breadcrumbs by default.
 */
export function shouldDisplayBreadcrumbs(
  rawPathname: string,
  hideOnAdmin = true
): boolean {
  const pathname = normalizePathname(rawPathname);
  if (pathname === '/') return false;
  if (hideOnAdmin && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    return false;
  }
  return true;
}

/**
 * Dynamically resolves an ordered list of breadcrumb items from the current app pathname,
 * using canonical labels for static pages, vertical metadata for /services/:vertical,
 * live blog post titles for /blog/:slug, and graceful segment humanization for any nested path.
 */
export function resolveRouteBreadcrumbs(
  rawPathname: string,
  options: ResolveBreadcrumbsOptions = {}
): BreadcrumbItem[] {
  const { blogPosts = [], isNotFound, hideOnAdmin = true } = options;
  const pathname = normalizePathname(rawPathname);

  if (!shouldDisplayBreadcrumbs(pathname, hideOnAdmin)) {
    return [];
  }

  const publishedPosts = blogPosts.filter((post) => post.published);
  const parsed = parseAppRoute(
    pathname,
    publishedPosts.map((post) => post.slug)
  );

  const rootItem: BreadcrumbItem = { label: 'Home', href: '/' };

  // 1. Explicit 404 or unrecognized single-level route
  if (isNotFound || parsed.kind === 'not-found') {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length >= 2 && STATIC_SEGMENT_LABELS[segments[0]]) {
      const parentHref = `/${segments[0]}`;
      return [
        rootItem,
        { label: STATIC_SEGMENT_LABELS[segments[0]], href: parentHref },
        { label: 'Page Not Found', href: pathname },
      ];
    }
    return [rootItem, { label: 'Page Not Found', href: pathname }];
  }

  // 2. Individual Blog Article (/blog/:slug)
  if (parsed.kind === 'blog-post' && parsed.blogSlug) {
    const matchedPost = publishedPosts.find((p) => p.slug === parsed.blogSlug);
    return [
      rootItem,
      { label: STATIC_SEGMENT_LABELS.blog, href: '/blog' },
      {
        label: matchedPost?.title || humanizePathSegment(parsed.blogSlug),
        href: `/blog/${parsed.blogSlug}`,
      },
    ];
  }

  // 3. Dedicated Service Vertical (/services/:vertical)
  if (
    parsed.kind === 'static' &&
    parsed.staticRoute &&
    parsed.staticRoute.startsWith('/services/')
  ) {
    const verticalSlug = parsed.staticRoute.replace('/services/', '') as VerticalSlug;
    const verticalMeta = VERTICALS[verticalSlug];
    return [
      rootItem,
      { label: STATIC_SEGMENT_LABELS.services, href: '/services' },
      {
        label: verticalMeta?.shortTitle || humanizePathSegment(verticalSlug),
        href: parsed.staticRoute,
      },
    ];
  }

  // 4. Static & nested fallback path builder
  const segments = pathname.split('/').filter(Boolean);
  const trail: BreadcrumbItem[] = [rootItem];
  let cumulativePath = '';

  for (const segment of segments) {
    cumulativePath += `/${segment}`;
    const label =
      STATIC_SEGMENT_LABELS[segment] || humanizePathSegment(segment);
    if (label) {
      trail.push({ label, href: cumulativePath });
    }
  }

  return trail;
}
