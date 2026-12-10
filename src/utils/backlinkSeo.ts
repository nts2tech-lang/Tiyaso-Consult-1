import type { SiteConfig } from '../types/advisory';

export const TIYASO_CIN = 'U70200DC2026PTC472567';
export const TIYASO_DIRECTOR_NAME = 'Sudama (Ankit)';
export const TIYASO_DIRECTOR_ROLE = 'Director';
export const TIYASO_DIRECTOR_PORTRAIT =
  '/assets/aistudio/Yellow_and_Black_Simple_Professional_LinkedIn_Profile_Picture_70f207c9.png';

/**
 * Deterministic public IndexNow verification key (not a secret — IndexNow requires
 * serving this exact key at `https://tiyaso.com/<key>.txt`).
 */
export const INDEXNOW_DEFAULT_KEY = 'tiyaso2026indexnow8f4c2a9e1b7d3056';

export interface IndexNowSubmissionPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface CitationSnippets {
  canonicalUrl: string;
  htmlLink: string;
  markdownLink: string;
  plainReference: string;
  linkedinShareUrl: string;
  twitterShareUrl: string;
  whatsappShareUrl: string;
}

export interface BacklinkOpportunity {
  id: string;
  platform: string;
  category: 'Search Engine & Local' | 'Business & Agency Directory' | 'Social & Authority' | 'Content Syndication';
  linkType: 'Dofollow / Authority' | 'Local NAP Citation' | 'Entity / Knowledge Graph' | 'Content Syndication';
  priority: 'Critical' | 'High' | 'Growth';
  submitUrl: string;
  recommendedAnchor: string;
  targetPath: string;
  actionNote: string;
}

export const HIGH_AUTHORITY_BACKLINK_DIRECTORY: BacklinkOpportunity[] = [
  {
    id: 'google-search-console',
    platform: 'Google Search Console',
    category: 'Search Engine & Local',
    linkType: 'Entity / Knowledge Graph',
    priority: 'Critical',
    submitUrl: 'https://search.google.com/search-console',
    recommendedAnchor: 'tiyaso.com sitemap',
    targetPath: '/sitemap.xml',
    actionNote: 'Submit https://tiyaso.com/sitemap.xml & request indexing for /, /services/ngo-growth, /services/business-growth, and /blog.',
  },
  {
    id: 'bing-webmaster',
    platform: 'Bing Webmaster Tools (Powers ChatGPT Search)',
    category: 'Search Engine & Local',
    linkType: 'Entity / Knowledge Graph',
    priority: 'Critical',
    submitUrl: 'https://www.bing.com/webmasters',
    recommendedAnchor: 'tiyaso.com sitemap & RSS',
    targetPath: '/sitemap.xml',
    actionNote: 'Import from Google Search Console and submit both /sitemap.xml and /rss.xml to feed Bing + ChatGPT Search.',
  },
  {
    id: 'google-business-profile',
    platform: 'Google Business Profile (Maps & Local Pack)',
    category: 'Search Engine & Local',
    linkType: 'Local NAP Citation',
    priority: 'Critical',
    submitUrl: 'https://business.google.com/',
    recommendedAnchor: 'TiyaSo Advisory Consultation',
    targetPath: '/',
    actionNote: 'List Tiyaso Pvt Ltd with exact NAP, CIN U70200DC2026PTC472567, 4 service categories, and weekly blog posts.',
  },
  {
    id: 'linkedin-company',
    platform: 'LinkedIn Company Page + Founder Profile',
    category: 'Social & Authority',
    linkType: 'Entity / Knowledge Graph',
    priority: 'Critical',
    submitUrl: 'https://www.linkedin.com/company/setup/new/',
    recommendedAnchor: 'TiyaSo Advisory Consultation (Tiyaso Pvt Ltd)',
    targetPath: '/',
    actionNote: 'Create company page linked to Sudama (Ankit) as Director and publish weekly LinkedIn Articles linking back to /blog guides.',
  },
  {
    id: 'crunchbase',
    platform: 'Crunchbase Organization Profile',
    category: 'Business & Agency Directory',
    linkType: 'Dofollow / Authority',
    priority: 'High',
    submitUrl: 'https://www.crunchbase.com/',
    recommendedAnchor: 'Tiyaso Pvt Ltd',
    targetPath: '/about',
    actionNote: 'High-trust Knowledge Graph entity source (DR 91). Include CIN U70200DC2026PTC472567, Director Sudama (Ankit), and New Delhi HQ.',
  },
  {
    id: 'clutch',
    platform: 'Clutch.co Consulting Directory',
    category: 'Business & Agency Directory',
    linkType: 'Dofollow / Authority',
    priority: 'High',
    submitUrl: 'https://clutch.co/get-listed',
    recommendedAnchor: 'TiyaSo Business & NGO Consulting',
    targetPath: '/services/business-growth',
    actionNote: 'List under Business Consulting & Tax/Compliance Advisory India (DR 90) and request 3 verified client reviews.',
  },
  {
    id: 'goodfirms',
    platform: 'GoodFirms Business Consulting Profile',
    category: 'Business & Agency Directory',
    linkType: 'Dofollow / Authority',
    priority: 'High',
    submitUrl: 'https://www.goodfirms.co/get-listed',
    recommendedAnchor: 'TiyaSo Advisory Consultation',
    targetPath: '/services',
    actionNote: 'Strong B2B consulting backlink (DR 84). Reference 271+ advisory services across NGO, Business, Preschool, and Campaigns.',
  },
  {
    id: 'indiamart',
    platform: 'IndiaMART Business Services Listing',
    category: 'Business & Agency Directory',
    linkType: 'Local NAP Citation',
    priority: 'High',
    submitUrl: 'https://seller.indiamart.com/',
    recommendedAnchor: 'NGO CSR & Business Compliance Consulting',
    targetPath: '/services/ngo-growth',
    actionNote: 'Top Indian B2B authority (DR 86) for GST, ISO, Trademark, NGO 12A/80G, and Play School franchise inquiries.',
  },
  {
    id: 'justdial',
    platform: 'Justdial & Sulekha Verified Business Listings',
    category: 'Business & Agency Directory',
    linkType: 'Local NAP Citation',
    priority: 'High',
    submitUrl: 'https://www.justdial.com/Free-Listing',
    recommendedAnchor: 'TiyaSo Advisory Consultation India',
    targetPath: '/contact',
    actionNote: 'Strengthens India local SEO signals and consistent NAP citations for New Delhi NCR & pan-India queries.',
  },
  {
    id: 'csrbox-ngo',
    platform: 'CSRBox / NGOBox Ecosystem & Partner Listings',
    category: 'Business & Agency Directory',
    linkType: 'Dofollow / Authority',
    priority: 'High',
    submitUrl: 'https://csrbox.org/',
    recommendedAnchor: 'NGO 12A, 80G & CSR-1 Advisory India',
    targetPath: '/services/ngo-growth',
    actionNote: 'Niche-relevant Indian CSR & NGO authority backlink directly boosting /services/ngo-growth rankings.',
  },
  {
    id: 'medium-syndication',
    platform: 'Medium & Substack Canonical Syndication',
    category: 'Content Syndication',
    linkType: 'Content Syndication',
    priority: 'Growth',
    submitUrl: 'https://medium.com/p/import',
    recommendedAnchor: 'Read the full TiyaSo compliance guide',
    targetPath: '/blog',
    actionNote: 'Use Medium Import Tool (sets rel=canonical automatically back to tiyaso.com) or auto-syndicate via https://tiyaso.com/rss.xml.',
  },
  {
    id: 'quora-reddit',
    platform: 'Quora Spaces & Indian Startup / NGO Communities',
    category: 'Content Syndication',
    linkType: 'Content Syndication',
    priority: 'Growth',
    submitUrl: 'https://www.quora.com/',
    recommendedAnchor: '12A/80G & GST Compliance Checklist',
    targetPath: '/blog/csr-1-12a-80g-readiness-checklist',
    actionNote: 'Answer high-intent Indian founder/NGO questions with genuine value and cite TiyaSo guides — AI models (Perplexity/ChatGPT) frequently cite Quora & Reddit.',
  },
];

function sanitizeOrigin(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.protocol}//${parsed.host}`.replace(/\/+$/, '');
  } catch {
    return 'https://tiyaso.com';
  }
}

/**
 * Builds a compliant IndexNow API v1 submission payload for Bing, ChatGPT Search,
 * Yandex, Seznam, and Naver instant URL discovery.
 */
export function buildIndexNowPayload(
  baseUrl: string,
  rawUrls: string[],
  key: string = INDEXNOW_DEFAULT_KEY
): IndexNowSubmissionPayload {
  const origin = sanitizeOrigin(baseUrl);
  const host = new URL(origin).host;
  const cleanKey = (key || INDEXNOW_DEFAULT_KEY).trim().replace(/[^a-zA-Z0-9-]/g, '');

  const uniqueUrls = Array.from(
    new Set(
      rawUrls
        .map((u) => {
          const trimmed = (u || '').trim();
          if (!trimmed) return '';
          if (/^https?:\/\//i.test(trimmed)) return trimmed;
          return `${origin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
        })
        .filter((u) => {
          try {
            return new URL(u).host === host;
          } catch {
            return false;
          }
        })
    )
  ).slice(0, 10000);

  return {
    host,
    key: cleanKey,
    keyLocation: `${origin}/${cleanKey}.txt`,
    urlList: uniqueUrls,
  };
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generates white-hat editorial attribution & social share links for any article or guide
 * so journalists, bloggers, NGOs, and researchers link back cleanly to tiyaso.com.
 */
export function buildCitationSnippets(params: {
  title: string;
  url: string;
  author?: string;
  publishedYear?: number;
}): CitationSnippets {
  const cleanTitle = params.title.trim();
  const cleanUrl = params.url.trim();
  const year = params.publishedYear ?? new Date().getFullYear();
  const authorLabel = params.author?.trim() || 'TiyaSo Advisory Consultation (Tiyaso Pvt Ltd)';

  const htmlLink = `<a href="${escapeHtmlAttr(cleanUrl)}" target="_blank" rel="noopener">${escapeHtmlAttr(cleanTitle)} — TiyaSo Advisory Consultation</a>`;
  const markdownLink = `[${cleanTitle} — TiyaSo Advisory Consultation](${cleanUrl})`;
  const plainReference = `${authorLabel} (${year}). "${cleanTitle}." TiyaSo Advisory Consultation (Tiyaso Pvt Ltd). Available at: ${cleanUrl}`;

  const encodedUrl = encodeURIComponent(cleanUrl);
  const encodedText = encodeURIComponent(`${cleanTitle} — TiyaSo Advisory Consultation`);

  return {
    canonicalUrl: cleanUrl,
    htmlLink,
    markdownLink,
    plainReference,
    linkedinShareUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    twitterShareUrl: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    whatsappShareUrl: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
  };
}

/**
 * Builds a clean UTM-tagged URL for tracking referral traffic from external backlinks in GTM/GA4.
 */
export function buildUtmBacklinkUrl(params: {
  targetUrl: string;
  source: string;
  medium: string;
  campaign: string;
}): string {
  const fallback = 'https://tiyaso.com/';
  let url: URL;
  try {
    url = new URL(params.targetUrl.trim() || fallback);
  } catch {
    url = new URL(fallback);
  }
  const clean = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

  const src = clean(params.source);
  const med = clean(params.medium);
  const cmp = clean(params.campaign);
  if (src) url.searchParams.set('utm_source', src);
  if (med) url.searchParams.set('utm_medium', med);
  if (cmp) url.searchParams.set('utm_campaign', cmp);
  return url.toString();
}

/**
 * Generates an authoritative, consistent NAP + CIN entity profile for directory & press submissions.
 */
export function buildOfficialNapProfile(
  siteConfig: Pick<SiteConfig, 'brandName' | 'officeAddress' | 'contactPhone' | 'contactEmail'>,
  baseUrl: string = 'https://tiyaso.com'
): string {
  const origin = sanitizeOrigin(baseUrl);
  return [
    `Brand Name: ${siteConfig.brandName}`,
    `Legal Entity: Tiyaso Pvt Ltd`,
    `Corporate Identification Number (CIN): ${TIYASO_CIN}`,
    `Director: ${TIYASO_DIRECTOR_NAME}`,
    `Official Website: ${origin}/`,
    `RSS Feed: ${origin}/rss.xml`,
    `Headquarters: ${siteConfig.officeAddress}`,
    `Phone: ${siteConfig.contactPhone}`,
    `Email: ${siteConfig.contactEmail}`,
    `Practice Areas: NGO Growth & CSR Funding (12A/80G/CSR-1/FCRA), Business Growth & Tax Compliance (GST/ITR/MCA/ISO/Trademark), Play School & Montessori Setup, Election Campaign Consulting`,
  ].join('\n');
}
