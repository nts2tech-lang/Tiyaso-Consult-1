import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SITE_CONFIG } from '../data/catalog';
import type { SiteConfig } from '../types/advisory';

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
}

interface FirestoreRestDocument {
  fields?: Record<string, FirestoreRestValue>;
}

const STRING_SITE_CONFIG_FIELDS: ReadonlyArray<keyof SiteConfig> = [
  'brandName',
  'poweredBy',
  'logoDataUrl',
  'headerCtaLabel',
  'announcementText',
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
];

// Fields that may intentionally be cleared to '' by the admin (e.g., removing a social link)
const ALLOW_EMPTY_FIELDS = new Set<keyof SiteConfig>([
  'linkedinUrl',
  'twitterUrl',
  'facebookUrl',
  'instagramUrl',
  'youtubeUrl',
  'announcementText',
  'regionalOffices',
  'packagesPageSeoTitle',
  'packagesPageSeoDescription',
]);

/**
 * Pure parser converting a Firestore REST API `siteConfig/main` document JSON
 * into a complete `SiteConfig` object merged cleanly on top of `fallback`.
 */
export function parseFirestoreSiteConfigDoc(
  rawDoc: unknown,
  fallback: SiteConfig = DEFAULT_SITE_CONFIG
): SiteConfig {
  if (!rawDoc || typeof rawDoc !== 'object') {
    return { ...fallback };
  }
  const fields = (rawDoc as FirestoreRestDocument).fields;
  if (!fields || typeof fields !== 'object') {
    return { ...fallback };
  }

  const merged: Record<string, unknown> = { ...fallback };

  for (const key of STRING_SITE_CONFIG_FIELDS) {
    const entry = fields[key];
    if (entry && typeof entry.stringValue === 'string') {
      const trimmed = entry.stringValue.trim();
      if (trimmed.length > 0 || ALLOW_EMPTY_FIELDS.has(key)) {
        merged[key] = trimmed;
      }
    }
  }

  if (fields.showAnnouncement && typeof fields.showAnnouncement.booleanValue === 'boolean') {
    merged.showAnnouncement = fields.showAnnouncement.booleanValue;
  }

  return merged as unknown as SiteConfig;
}

function readFirebaseConfig(rootDir: string): {
  projectId: string;
  firestoreDatabaseId: string;
} | null {
  try {
    const cfgPath = path.resolve(rootDir, 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    const projectId = (parsed.projectId || '').trim();
    const firestoreDatabaseId = (parsed.firestoreDatabaseId || '(default)').trim();
    if (!projectId) return null;
    return { projectId, firestoreDatabaseId };
  } catch {
    return null;
  }
}

/**
 * Fetches the live public `siteConfig/main` document from Cloud Firestore so
 * server-side SEO, `/llms.txt`, `/llms-full.txt`, `/rss.xml`, and static Vite builds
 * always reflect the latest Contact Us address, phone, WhatsApp, email, and social links
 * saved in Admin Portal -> Site Settings.
 */
export async function fetchLiveSiteConfig(options?: {
  rootDir?: string;
  timeoutMs?: number;
  fallback?: SiteConfig;
}): Promise<SiteConfig> {
  const fallback = options?.fallback ?? DEFAULT_SITE_CONFIG;
  const rootDir = options?.rootDir ?? process.cwd();
  const timeoutMs = options?.timeoutMs ?? 3500;

  const fb = readFirebaseConfig(rootDir);
  if (!fb || typeof fetch !== 'function') {
    return { ...fallback };
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    fb.projectId
  )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/siteConfig/main`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { ...fallback };
    }
    const json = (await resp.json()) as unknown;
    return parseFirestoreSiteConfigDoc(json, fallback);
  } catch {
    return { ...fallback };
  } finally {
    clearTimeout(timer);
  }
}

let cachedEntry: { config: SiteConfig; expiresAt: number } | null = null;
let inflightPromise: Promise<SiteConfig> | null = null;

/**
 * Returns the live Firestore `siteConfig/main` with short-TTL in-memory caching
 * (default 60s) so SSR routes, `/llms.txt`, and `/rss.xml` stay fast while picking up
 * Contact Us / Site Settings edits automatically without a server restart.
 */
export async function getCachedLiveSiteConfig(options?: {
  rootDir?: string;
  ttlMs?: number;
  forceRefresh?: boolean;
  fallback?: SiteConfig;
}): Promise<SiteConfig> {
  const ttlMs = options?.ttlMs ?? 60_000;
  const now = Date.now();
  if (!options?.forceRefresh && cachedEntry && cachedEntry.expiresAt > now) {
    return cachedEntry.config;
  }
  if (!options?.forceRefresh && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = fetchLiveSiteConfig({
    rootDir: options?.rootDir,
    fallback: options?.fallback,
  })
    .then((config) => {
      cachedEntry = { config, expiresAt: Date.now() + ttlMs };
      return config;
    })
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function clearLiveSiteConfigCache(): void {
  cachedEntry = null;
  inflightPromise = null;
}
