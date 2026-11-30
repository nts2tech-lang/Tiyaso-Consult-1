import { normalizePathname } from './seo';

export interface SeoMetaSnapshot {
  description?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
}

export type SeoAuditWarningCode =
  | 'missing-description'
  | 'missing-og-description'
  | 'missing-og-image'
  | 'invalid-og-image';

export interface SeoAuditWarning {
  code: SeoAuditWarningCode;
  tag: string;
  message: string;
}

const VALID_OG_IMAGE_PATTERN = /^(https?:\/\/[^\s]+|\/[^\s]+)$/i;

/**
 * Returns true for indexable main site routes (excludes private /admin routes).
 */
export function isMainPublicSeoRoute(rawPathname: string): boolean {
  const pathname = normalizePathname(rawPathname);
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return false;
  }
  return true;
}

/**
 * Audits essential description and Open Graph image meta tags for a route.
 */
export function auditRouteSeoMeta(
  rawPathname: string,
  snapshot: SeoMetaSnapshot
): SeoAuditWarning[] {
  if (!isMainPublicSeoRoute(rawPathname)) {
    return [];
  }

  const warnings: SeoAuditWarning[] = [];
  const description = (snapshot.description ?? '').trim();
  const ogDescription = (snapshot.ogDescription ?? '').trim();
  const ogImage = (snapshot.ogImage ?? '').trim();

  if (!description) {
    warnings.push({
      code: 'missing-description',
      tag: 'meta[name="description"]',
      message: 'Missing or empty <meta name="description"> tag.',
    });
  }

  if (!ogDescription) {
    warnings.push({
      code: 'missing-og-description',
      tag: 'meta[property="og:description"]',
      message: 'Missing or empty <meta property="og:description"> tag.',
    });
  }

  if (!ogImage) {
    warnings.push({
      code: 'missing-og-image',
      tag: 'meta[property="og:image"]',
      message: 'Missing or empty <meta property="og:image"> tag.',
    });
  } else if (!VALID_OG_IMAGE_PATTERN.test(ogImage)) {
    warnings.push({
      code: 'invalid-og-image',
      tag: 'meta[property="og:image"]',
      message: `Invalid <meta property="og:image"> URL "${ogImage}". Expected an absolute http(s) URL or root-relative asset path.`,
    });
  }

  return warnings;
}

/**
 * Formats a concise developer console warning block for missing SEO meta tags.
 */
export function formatSeoAuditWarningMessage(
  rawPathname: string,
  warnings: SeoAuditWarning[]
): string {
  const pathname = normalizePathname(rawPathname);
  const details = warnings
    .map((w) => `  - ${w.tag}: ${w.message}`)
    .join('\n');
  return `[SEO Audit] Route "${pathname}" is missing essential meta tags:\n${details}`;
}
