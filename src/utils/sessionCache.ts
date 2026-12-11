/**
 * Lightweight, TTL-aware `sessionStorage` cache for public advisory datasets
 * (services, packages, categories, FAQs, blog posts, testimonials, and site config).
 *
 * Prevents redundant Firestore reads across full-page navigations, refreshes, and
 * provider remounts within the active browser session while remaining resilient to
 * private-browsing restrictions, storage quota limits, and corrupted JSON payloads.
 */

export const SESSION_CACHE_VERSION = 1;
export const SESSION_CACHE_PREFIX = 'tiyaso_advisory_cache_v1:';
export const DEFAULT_SESSION_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export const ADVISORY_SESSION_CACHE_KEYS = {
  siteConfig: 'siteConfig',
  services: 'services',
  faqs: 'faqs',
  blogPosts: 'blogPosts',
  packagesBundle: 'packagesBundle',
  testimonials: 'testimonials',
  digitalProducts: 'digitalProducts',
  paymentGateways: 'paymentGateways',
} as const;

export type AdvisorySessionCacheKey =
  (typeof ADVISORY_SESSION_CACHE_KEYS)[keyof typeof ADVISORY_SESSION_CACHE_KEYS];

export interface StorageLike {
  readonly length: number;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
}

export interface SessionCacheEnvelope<T> {
  version: number;
  cachedAt: number;
  expiresAt: number;
  data: T;
}

export interface ReadSessionCacheOptions {
  /** Optional stricter max-age override (ms) evaluated against `cachedAt`. */
  maxAgeMs?: number;
  /** Current timestamp override (ms) for deterministic testing. */
  now?: number;
  /** Optional custom storage implementation (defaults to `window.sessionStorage`). */
  storage?: StorageLike | null;
}

export interface WriteSessionCacheOptions {
  /** Cache lifetime in milliseconds (defaults to 10 minutes). */
  ttlMs?: number;
  /** Current timestamp override (ms) for deterministic testing. */
  now?: number;
  /** Optional custom storage implementation (defaults to `window.sessionStorage`). */
  storage?: StorageLike | null;
}

function getDefaultSessionStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return null;
    }
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function buildSessionCacheStorageKey(key: string): string {
  return `${SESSION_CACHE_PREFIX}${key}`;
}

function isValidEnvelope<T>(value: unknown): value is SessionCacheEnvelope<T> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.version === 'number' &&
    typeof record.cachedAt === 'number' &&
    Number.isFinite(record.cachedAt) &&
    typeof record.expiresAt === 'number' &&
    Number.isFinite(record.expiresAt) &&
    'data' in record
  );
}

/**
 * Reads a cached entry from `sessionStorage`.
 * Returns `null` on cache miss, schema mismatch, JSON corruption, or TTL expiry
 * (and proactively evicts stale/corrupted entries).
 */
export function readSessionCache<T>(
  key: string,
  options: ReadSessionCacheOptions = {}
): T | null {
  const storage =
    options.storage === undefined ? getDefaultSessionStorage() : options.storage;
  if (!storage) return null;

  const storageKey = buildSessionCacheStorageKey(key);
  let raw: string | null = null;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidEnvelope<T>(parsed) || parsed.version !== SESSION_CACHE_VERSION) {
      safeRemoveItem(storage, storageKey);
      return null;
    }

    const now = options.now ?? Date.now();
    const isExpiredByEnvelope = now >= parsed.expiresAt;
    const isExpiredByMaxAge =
      typeof options.maxAgeMs === 'number' &&
      now - parsed.cachedAt >= options.maxAgeMs;

    if (isExpiredByEnvelope || isExpiredByMaxAge) {
      safeRemoveItem(storage, storageKey);
      return null;
    }

    return parsed.data;
  } catch {
    safeRemoveItem(storage, storageKey);
    return null;
  }
}

/**
 * Writes a value into `sessionStorage` wrapped in a versioned TTL envelope.
 * Never throws on QuotaExceededError or disabled storage; returns `true` if persisted.
 */
export function writeSessionCache<T>(
  key: string,
  data: T,
  options: WriteSessionCacheOptions = {}
): boolean {
  const storage =
    options.storage === undefined ? getDefaultSessionStorage() : options.storage;
  if (!storage) return false;

  const now = options.now ?? Date.now();
  const ttlMs =
    typeof options.ttlMs === 'number' && options.ttlMs > 0
      ? options.ttlMs
      : DEFAULT_SESSION_CACHE_TTL_MS;

  const envelope: SessionCacheEnvelope<T> = {
    version: SESSION_CACHE_VERSION,
    cachedAt: now,
    expiresAt: now + ttlMs,
    data,
  };

  try {
    storage.setItem(buildSessionCacheStorageKey(key), JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns `true` when a non-expired, valid cached entry exists for `key`.
 */
export function isSessionCacheFresh(
  key: string,
  options: ReadSessionCacheOptions = {}
): boolean {
  return readSessionCache<unknown>(key, options) !== null;
}

/**
 * Evicts a single cached dataset from `sessionStorage`.
 */
export function invalidateSessionCache(
  key: string,
  storage?: StorageLike | null
): void {
  const target = storage === undefined ? getDefaultSessionStorage() : storage;
  if (!target) return;
  safeRemoveItem(target, buildSessionCacheStorageKey(key));
}

/**
 * Clears all TiyaSo advisory cache keys from `sessionStorage` without touching
 * unrelated keys belonging to other libraries or browser state.
 */
export function clearAdvisorySessionCache(storage?: StorageLike | null): void {
  const target = storage === undefined ? getDefaultSessionStorage() : storage;
  if (!target) return;

  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < target.length; i += 1) {
      const k = target.key(i);
      if (k && k.startsWith(SESSION_CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      safeRemoveItem(target, k);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

function safeRemoveItem(storage: StorageLike, storageKey: string): void {
  try {
    storage.removeItem(storageKey);
  } catch {
    // Ignore storage removal errors
  }
}
