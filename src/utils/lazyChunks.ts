import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export interface LazyWithRetryOptions {
  retries?: number;
  retryDelayMs?: number;
}

export interface PreloadableLazyComponent<T extends ComponentType<any>> {
  Component: LazyExoticComponent<T>;
  preload: () => Promise<{ default: T }>;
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
  throw lastError;
}

/**
 * Wraps React.lazy with retry logic and an idempotent `.preload()` trigger for
 * hover/focus warming (e.g., warming AdminDashboardPage only when a user hovers Admin).
 */
export function createLazyComponent<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options?: LazyWithRetryOptions
): PreloadableLazyComponent<T> {
  let pendingPromise: Promise<{ default: T }> | null = null;

  const load = (): Promise<{ default: T }> => {
    if (!pendingPromise) {
      pendingPromise = importWithRetry(importer, options).catch((err) => {
        // Clear cached failure so a subsequent retry click can re-attempt cleanly
        pendingPromise = null;
        throw err;
      });
    }
    return pendingPromise;
  };

  return {
    Component: lazy(load),
    preload: load,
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
  void AdminDashboardLazy.preload();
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
export const PackagesPageLazy = createLazyComponent(() =>
  import('../pages/PackagesPage').then((mod) => ({
    default: mod.PackagesPage,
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
