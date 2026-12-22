import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export const CHUNK_RELOAD_STORAGE_KEY = 'tiyaso_chunk_reload_at';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export interface LazyWithRetryOptions {
  retries?: number;
  retryDelayMs?: number;
  recoverOnDynamicImportError?: boolean;
}

export interface PreloadableLazyComponent<T extends ComponentType<any>> {
  Component: LazyExoticComponent<T>;
  preload: () => Promise<{ default: T }>;
}

/**
 * Returns true when an error indicates a failed dynamic ES module or Vite chunk fetch
 * (e.g., transient network drop, dev server restart, or post-deploy chunk hash rotation).
 */
export function isDynamicImportFetchError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|Unable to preload CSS/i.test(
    message
  );
}

/**
 * Loop-protection guard ensuring automatic chunk-recovery reloads run at most once
 * within the configured cooldown window.
 */
export function shouldTriggerChunkRecoveryReload(
  lastReloadMs: number | null | undefined,
  nowMs: number,
  cooldownMs = CHUNK_RELOAD_COOLDOWN_MS
): boolean {
  if (typeof lastReloadMs !== 'number' || !Number.isFinite(lastReloadMs) || lastReloadMs <= 0) {
    return true;
  }
  return nowMs - lastReloadMs > cooldownMs;
}

/**
 * Attempts a single loop-protected full page reload to clear Chromium's cached
 * failed ES module map entry and fetch fresh module URLs from the server.
 */
export function recoverFromChunkLoadError(options?: {
  reload?: () => void;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  nowMs?: number;
  cooldownMs?: number;
}): boolean {
  if (typeof window === 'undefined' && !options?.reload) {
    return false;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const cooldownMs = options?.cooldownMs ?? CHUNK_RELOAD_COOLDOWN_MS;
  const reloadFn = options?.reload ?? (() => window.location.reload());

  let storage: Pick<Storage, 'getItem' | 'setItem'> | null = null;
  if (options && 'storage' in options) {
    storage = options.storage ?? null;
  } else if (typeof window !== 'undefined') {
    try {
      storage = window.sessionStorage;
    } catch {
      storage = null;
    }
  }

  try {
    const rawLast = storage?.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReloadMs = rawLast ? Number(rawLast) : null;
    if (!shouldTriggerChunkRecoveryReload(lastReloadMs, nowMs, cooldownMs)) {
      return false;
    }
    storage?.setItem(CHUNK_RELOAD_STORAGE_KEY, String(nowMs));
  } catch {
    // If sessionStorage is blocked in a restricted iframe, skip auto-reload to avoid loops
    return false;
  }

  reloadFn();
  return true;
}

/**
 * Retries a dynamic ES module import with linear backoff so transient network blips
 * or post-deploy chunk hash transitions recover gracefully without breaking the route.
 */
export async function importWithRetry<T>(
  importer: () => Promise<T>,
  options: LazyWithRetryOptions = {}
): Promise<T> {
  const maxRetries = Math.max(0, options.retries ?? 2);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? 300);

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await importer();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries && retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
      }
    }
  }

  if (options.recoverOnDynamicImportError && isDynamicImportFetchError(lastError)) {
    const triggered = recoverFromChunkLoadError();
    if (triggered) {
      // Keep Suspense fallback visible while the browser seamlessly reloads fresh modules
      return new Promise<T>(() => {});
    }
  }

  throw lastError;
}

/**
 * Wraps React.lazy with retry logic, seamless chunk-recovery reload on render failure,
 * and an idempotent `.preload()` trigger for hover/focus warming.
 */
export function createLazyComponent<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options?: LazyWithRetryOptions
): PreloadableLazyComponent<T> {
  let pendingPromise: Promise<{ default: T }> | null = null;

  const load = (recoverOnFailure: boolean): Promise<{ default: T }> => {
    if (!pendingPromise) {
      pendingPromise = importWithRetry(importer, {
        ...options,
        recoverOnDynamicImportError: recoverOnFailure,
      }).catch((err) => {
        // Clear cached failure so a subsequent retry click can re-attempt cleanly
        pendingPromise = null;
        throw err;
      });
    }
    return pendingPromise;
  };

  return {
    Component: lazy(() => load(true)),
    preload: () => load(false),
  };
}

// Isolated Admin Dashboard chunk — never downloaded on public landing pages
export const AdminDashboardLazy = createLazyComponent(
  () =>
    import('../pages/AdminDashboardPage').then((mod) => ({
      default: mod.AdminDashboardPage,
    })),
  { retries: 2, retryDelayMs: 350 }
);

export const preloadAdminDashboard = (): void => {
  void AdminDashboardLazy.preload().catch(() => {});
};

// Secondary public routes — split off the Home & Service LCP initial entry bundle
export const AboutPageLazy = createLazyComponent(() =>
  import('../pages/AboutPage').then((mod) => ({ default: mod.AboutPage }))
);
export const ServicesHubPageLazy = createLazyComponent(() =>
  import('../pages/ServicesHubPage').then((mod) => ({
    default: mod.ServicesHubPage,
  }))
);
export const DigitalIndiaPageLazy = createLazyComponent(() =>
  import('../pages/DigitalIndiaPage').then((mod) => ({
    default: mod.DigitalIndiaPage,
  }))
);
export const PackagesPageLazy = createLazyComponent(() =>
  import('../pages/PackagesPage').then((mod) => ({
    default: mod.PackagesPage,
  }))
);
export const ShopPageLazy = createLazyComponent(() =>
  import('../pages/ShopPage').then((mod) => ({
    default: mod.ShopPage,
  }))
);
export const BlogPageLazy = createLazyComponent(() =>
  import('../pages/BlogPage').then((mod) => ({ default: mod.BlogPage }))
);
export const ContactPageLazy = createLazyComponent(() =>
  import('../pages/ContactPage').then((mod) => ({ default: mod.ContactPage }))
);
export const PrivacyPolicyPageLazy = createLazyComponent(() =>
  import('../pages/PrivacyPolicyPage').then((mod) => ({
    default: mod.PrivacyPolicyPage,
  }))
);
export const TermsConditionsPageLazy = createLazyComponent(() =>
  import('../pages/TermsConditionsPage').then((mod) => ({
    default: mod.TermsConditionsPage,
  }))
);
export const NotFoundPageLazy = createLazyComponent(() =>
  import('../pages/NotFoundPage').then((mod) => ({ default: mod.NotFoundPage }))
);

// Below-the-fold & interactive overlays — defers motion/modal/chart JS off critical LCP path
export const TestimonialCarouselLazy = createLazyComponent(() =>
  import('../components/TestimonialCarousel').then((mod) => ({
    default: mod.TestimonialCarousel,
  }))
);
export const ClientTestimonialLazy = TestimonialCarouselLazy;
export const ProjectOutcomesChartLazy = createLazyComponent(() =>
  import('../components/ProjectOutcomesChart').then((mod) => ({
    default: mod.ProjectOutcomesChart,
  }))
);
export const BookingModalLazy = createLazyComponent(() =>
  import('../components/BookingModal').then((mod) => ({
    default: mod.BookingModal,
  }))
);
export const SearchModalLazy = createLazyComponent(() =>
  import('../components/SearchModal').then((mod) => ({
    default: mod.SearchModal,
  }))
);
