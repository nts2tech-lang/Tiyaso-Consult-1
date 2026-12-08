import type {
  BlogPost,
  FaqItem,
  ServiceItem,
  SiteConfig,
  VerticalSlug,
} from '../types/advisory';
import { slugify } from './validators';

const VALID_VERTICALS: readonly VerticalSlug[] = [
  'business-growth',
  'play-school',
  'election-campaign',
  'ngo-growth',
];

export const SITE_CONFIG_ALLOWED_KEYS = [
  'id',
  'brandName',
  'poweredBy',
  'logoDataUrl',
  'headerCtaLabel',
  'announcementText',
  'showAnnouncement',
  'footerTagline',
  'copyrightText',
  'newsletterHeading',
  'contactEmail',
  'contactPhone',
  'whatsappNumber',
  'officeAddress',
  'workingHours',
  'regionalOffices',
  'linkedinUrl',
  'twitterUrl',
  'facebookUrl',
  'instagramUrl',
  'youtubeUrl',
  'packagesPageEyebrow',
  'packagesPageHeading',
  'packagesPageDescription',
  'packagesDeliveryNote',
  'packagesPageSeoTitle',
  'packagesPageSeoDescription',
  'testimonialsEyebrow',
  'testimonialsHeading',
  'googleSheetsWebhookUrl',
  'updatedAt',
] as const;

export const SITE_CONFIG_MAX_LENGTHS = {
  id: 64,
  brandName: 120,
  poweredBy: 120,
  logoDataUrl: 600000,
  headerCtaLabel: 60,
  announcementText: 240,
  footerTagline: 300,
  copyrightText: 200,
  newsletterHeading: 120,
  contactEmail: 160,
  contactPhone: 40,
  whatsappNumber: 40,
  officeAddress: 400,
  workingHours: 160,
  regionalOffices: 300,
  linkedinUrl: 300,
  twitterUrl: 300,
  facebookUrl: 300,
  instagramUrl: 300,
  youtubeUrl: 300,
  packagesPageEyebrow: 80,
  packagesPageHeading: 160,
  packagesPageDescription: 450,
  packagesDeliveryNote: 180,
  packagesPageSeoTitle: 160,
  packagesPageSeoDescription: 320,
  testimonialsEyebrow: 120,
  testimonialsHeading: 180,
  googleSheetsWebhookUrl: 400,
  updatedAt: 64,
} as const;

export const BLOG_POST_ALLOWED_KEYS = [
  'id',
  'title',
  'slug',
  'category',
  'author',
  'authorRole',
  'excerpt',
  'content',
  'coverImage',
  'coverAlt',
  'seoTitle',
  'seoDescription',
  'relatedVertical',
  'references',
  'faqs',
  'readTimeMinutes',
  'published',
  'publishedAt',
  'updatedAt',
] as const;

export const SERVICE_ITEM_ALLOWED_KEYS = [
  'id',
  'vertical',
  'subCategory',
  'number',
  'title',
  'summary',
  'deliverables',
  'featured',
  'active',
  'createdAt',
  'updatedAt',
] as const;

export const FAQ_ITEM_ALLOWED_KEYS = [
  'id',
  'vertical',
  'topic',
  'question',
  'answer',
  'order',
  'active',
  'createdAt',
  'updatedAt',
] as const;

function cleanStr(value: unknown, maxLength: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : fallback;
  return raw.slice(0, maxLength);
}

function isValidVertical(value: unknown): value is VerticalSlug {
  return typeof value === 'string' && (VALID_VERTICALS as readonly string[]).includes(value);
}

/**
 * Authoritatively merges Firestore `siteConfig/main` on top of code defaults,
 * stripping any legacy/unknown keys and ensuring missing optional fields fall back cleanly.
 */
export function mergeRemoteSiteConfig(
  defaults: SiteConfig,
  remote: Partial<SiteConfig> | null | undefined
): SiteConfig {
  if (!remote || typeof remote !== 'object') {
    return { ...defaults };
  }
  return sanitizeSiteConfigPayload(defaults, remote, remote.updatedAt || defaults.updatedAt);
}

/**
 * Produces a strict Firestore-compliant SiteConfig payload whose keys and string lengths
 * match `firebase-blueprint.json` and `firestore.rules` (`isValidSiteConfig`) verbatim.
 */
export function sanitizeSiteConfigPayload(
  current: SiteConfig,
  patch: Partial<SiteConfig>,
  updatedAtIso = new Date().toISOString()
): SiteConfig {
  const merged = { ...current, ...patch };
  const rawBrand = cleanStr(merged.brandName, SITE_CONFIG_MAX_LENGTHS.brandName);
  const brandName =
    rawBrand.length >= 2
      ? rawBrand
      : cleanStr(current.brandName, SITE_CONFIG_MAX_LENGTHS.brandName) ||
        'TiyaSo Advisory Consultation';

  const logoDataUrl =
    typeof merged.logoDataUrl === 'string'
      ? merged.logoDataUrl.trim().slice(0, SITE_CONFIG_MAX_LENGTHS.logoDataUrl)
      : '';

  const sanitized: SiteConfig = {
    id: 'main',
    brandName,
    poweredBy: cleanStr(merged.poweredBy, SITE_CONFIG_MAX_LENGTHS.poweredBy),
    logoDataUrl,
    headerCtaLabel: cleanStr(
      merged.headerCtaLabel,
      SITE_CONFIG_MAX_LENGTHS.headerCtaLabel
    ),
    announcementText: cleanStr(
      merged.announcementText,
      SITE_CONFIG_MAX_LENGTHS.announcementText
    ),
    showAnnouncement: Boolean(merged.showAnnouncement),
    footerTagline: cleanStr(
      merged.footerTagline,
      SITE_CONFIG_MAX_LENGTHS.footerTagline
    ),
    copyrightText: cleanStr(
      merged.copyrightText,
      SITE_CONFIG_MAX_LENGTHS.copyrightText
    ),
    newsletterHeading: cleanStr(
      merged.newsletterHeading,
      SITE_CONFIG_MAX_LENGTHS.newsletterHeading
    ),
    contactEmail: cleanStr(
      merged.contactEmail,
      SITE_CONFIG_MAX_LENGTHS.contactEmail
    ),
    contactPhone: cleanStr(
      merged.contactPhone,
      SITE_CONFIG_MAX_LENGTHS.contactPhone
    ),
    whatsappNumber: cleanStr(
      merged.whatsappNumber,
      SITE_CONFIG_MAX_LENGTHS.whatsappNumber
    ),
    officeAddress: cleanStr(
      merged.officeAddress,
      SITE_CONFIG_MAX_LENGTHS.officeAddress
    ),
    workingHours: cleanStr(
      merged.workingHours,
      SITE_CONFIG_MAX_LENGTHS.workingHours
    ),
    regionalOffices: cleanStr(
      merged.regionalOffices,
      SITE_CONFIG_MAX_LENGTHS.regionalOffices
    ),
    linkedinUrl: cleanStr(merged.linkedinUrl, SITE_CONFIG_MAX_LENGTHS.linkedinUrl),
    twitterUrl: cleanStr(merged.twitterUrl, SITE_CONFIG_MAX_LENGTHS.twitterUrl),
    facebookUrl: cleanStr(merged.facebookUrl, SITE_CONFIG_MAX_LENGTHS.facebookUrl),
    instagramUrl: cleanStr(
      merged.instagramUrl,
      SITE_CONFIG_MAX_LENGTHS.instagramUrl
    ),
    youtubeUrl: cleanStr(merged.youtubeUrl, SITE_CONFIG_MAX_LENGTHS.youtubeUrl),
    updatedAt: cleanStr(updatedAtIso, SITE_CONFIG_MAX_LENGTHS.updatedAt) || new Date().toISOString(),
  };

  if (merged.packagesPageEyebrow !== undefined) {
    sanitized.packagesPageEyebrow = cleanStr(
      merged.packagesPageEyebrow,
      SITE_CONFIG_MAX_LENGTHS.packagesPageEyebrow
    );
  }
  if (merged.packagesPageHeading !== undefined) {
    sanitized.packagesPageHeading = cleanStr(
      merged.packagesPageHeading,
      SITE_CONFIG_MAX_LENGTHS.packagesPageHeading
    );
  }
  if (merged.packagesPageDescription !== undefined) {
    sanitized.packagesPageDescription = cleanStr(
      merged.packagesPageDescription,
      SITE_CONFIG_MAX_LENGTHS.packagesPageDescription
    );
  }
  if (merged.packagesDeliveryNote !== undefined) {
    sanitized.packagesDeliveryNote = cleanStr(
      merged.packagesDeliveryNote,
      SITE_CONFIG_MAX_LENGTHS.packagesDeliveryNote
    );
  }
  if (merged.packagesPageSeoTitle !== undefined) {
    sanitized.packagesPageSeoTitle = cleanStr(
      merged.packagesPageSeoTitle,
      SITE_CONFIG_MAX_LENGTHS.packagesPageSeoTitle
    );
  }
  if (merged.packagesPageSeoDescription !== undefined) {
    sanitized.packagesPageSeoDescription = cleanStr(
      merged.packagesPageSeoDescription,
      SITE_CONFIG_MAX_LENGTHS.packagesPageSeoDescription
    );
  }
  if (merged.testimonialsEyebrow !== undefined) {
    sanitized.testimonialsEyebrow = cleanStr(
      merged.testimonialsEyebrow,
      SITE_CONFIG_MAX_LENGTHS.testimonialsEyebrow
    );
  }
  if (merged.testimonialsHeading !== undefined) {
    sanitized.testimonialsHeading = cleanStr(
      merged.testimonialsHeading,
      SITE_CONFIG_MAX_LENGTHS.testimonialsHeading
    );
  }
  if (merged.googleSheetsWebhookUrl !== undefined) {
    sanitized.googleSheetsWebhookUrl = cleanStr(
      merged.googleSheetsWebhookUrl,
      SITE_CONFIG_MAX_LENGTHS.googleSheetsWebhookUrl
    );
  }

  return sanitized;
}

/**
 * Produces a strict Firestore-compliant ServiceItem payload matching `isValidService`.
 */
export function sanitizeServiceItemPayload(
  item: ServiceItem,
  updatedAtIso = item.updatedAt || new Date().toISOString()
): ServiceItem {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `svc-${Date.now()}`;
  const title = cleanStr(item.title, 160);
  const summary = cleanStr(item.summary, 600);
  const out: ServiceItem = {
    id: safeId,
    vertical: isValidVertical(item.vertical) ? item.vertical : 'business-growth',
    title: title.length >= 2 ? title : 'Advisory Service',
    summary,
    active: Boolean(item.active),
    createdAt: cleanStr(item.createdAt, 64) || updatedAtIso,
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
    number: Number.isFinite(item.number) ? Math.max(1, Math.round(item.number)) : 1,
  };
  if (item.subCategory !== undefined) {
    out.subCategory = cleanStr(item.subCategory, 120);
  }
  if (item.featured !== undefined) {
    out.featured = Boolean(item.featured);
  }
  if (Array.isArray(item.deliverables)) {
    out.deliverables = item.deliverables
      .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
      .map((d) => d.trim().slice(0, 220))
      .slice(0, 12);
  }
  return out;
}

/**
 * Produces a strict Firestore-compliant FaqItem payload matching `isValidFaq`.
 */
export function sanitizeFaqItemPayload(
  item: FaqItem,
  updatedAtIso = item.updatedAt || new Date().toISOString()
): FaqItem {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `faq-${Date.now()}`;
  return {
    id: safeId,
    vertical: isValidVertical(item.vertical) ? item.vertical : 'business-growth',
    topic: cleanStr(item.topic, 80),
    question: cleanStr(item.question, 260),
    answer: cleanStr(item.answer, 2000),
    order: Math.min(500, Math.max(1, Math.round(Number(item.order) || 1))),
    active: Boolean(item.active),
    createdAt: cleanStr(item.createdAt, 64) || updatedAtIso,
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
  };
}

/**
 * Produces a strict Firestore-compliant BlogPost payload matching `isValidBlogPost`.
 */
export function sanitizeBlogPostPayload(
  post: BlogPost,
  updatedAtIso = post.updatedAt || new Date().toISOString()
): BlogPost {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `blog-${Date.now()}`;
  const rawSlug = slugify(post.slug || post.title || safeId) || `post-${Date.now()}`;
  const out: BlogPost = {
    id: safeId,
    title: cleanStr(post.title, 200),
    slug: rawSlug.slice(0, 160),
    category: cleanStr(post.category, 80) || 'Business Growth',
    author: cleanStr(post.author, 100) || 'TiyaSo Advisory Desk',
    excerpt: cleanStr(post.excerpt, 400),
    content: cleanStr(post.content, 12000),
    coverImage: cleanStr(post.coverImage, 500),
    readTimeMinutes: Math.min(
      60,
      Math.max(1, Math.round(Number(post.readTimeMinutes) || 4))
    ),
    published: Boolean(post.published),
    publishedAt: cleanStr(post.publishedAt, 64) || updatedAtIso,
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
  };

  if (typeof post.authorRole === 'string' && post.authorRole.trim()) {
    out.authorRole = cleanStr(post.authorRole, 120);
  }
  if (typeof post.coverAlt === 'string' && post.coverAlt.trim()) {
    out.coverAlt = cleanStr(post.coverAlt, 260);
  }
  if (typeof post.seoTitle === 'string' && post.seoTitle.trim()) {
    out.seoTitle = cleanStr(post.seoTitle, 180);
  }
  if (typeof post.seoDescription === 'string' && post.seoDescription.trim()) {
    out.seoDescription = cleanStr(post.seoDescription, 360);
  }
  if (isValidVertical(post.relatedVertical)) {
    out.relatedVertical = post.relatedVertical;
  }
  if (Array.isArray(post.references) && post.references.length > 0) {
    out.references = post.references
      .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      .slice(0, 12)
      .map((r) => cleanStr(r, 300));
  }
  if (Array.isArray(post.faqs) && post.faqs.length > 0) {
    out.faqs = post.faqs
      .filter((f) => f && typeof f.question === 'string' && typeof f.answer === 'string')
      .slice(0, 10)
      .map((f) => ({
        question: cleanStr(f.question, 260),
        answer: cleanStr(f.answer, 1200),
      }));
  }

  return out;
}

/**
 * Formats a Firestore write error into a clear, actionable admin error message.
 */
export function formatAdminFirestoreWriteError(
  error: unknown,
  entityLabel: string
): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('quota exceeded')) {
    return `Firestore daily quota exceeded while saving ${entityLabel}. Quota resets at midnight Pacific Time.`;
  }
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return `Cloud Firestore rejected saving ${entityLabel} (permission denied). Ensure you are signed in with an authorized verified Google Admin account and all fields are within allowed length limits.`;
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return `Unable to reach Cloud Firestore while saving ${entityLabel}. Check your internet connection and try again.`;
  }
  return `Failed to save ${entityLabel} to Cloud Firestore. Please verify your admin session and try again.`;
}
