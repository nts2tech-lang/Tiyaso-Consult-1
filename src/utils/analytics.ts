/**
 * Opt-in Search Engine Verification & Analytics integration helpers.
 * Only activates when the website owner supplies genuine verification tokens
 * or tracking IDs via Vite environment variables (see .env.example).
 * Never injects fabricated tokens or placeholder tracking scripts.
 */

const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/i;
const GA4_ID_PATTERN = /^G-[A-Z0-9]{6,14}$/i;
const CLARITY_ID_PATTERN = /^[a-z0-9]{6,20}$/i;

export interface ExternalSeoEnvConfig {
  siteUrl: string;
  googleVerification: string;
  bingVerification: string;
  gtmContainerId: string;
  ga4MeasurementId: string;
  clarityProjectId: string;
  gbpProfileUrl: string;
}

export function isValidGtmContainerId(id: string | undefined): boolean {
  const trimmed = (id ?? '').trim();
  return Boolean(trimmed && GTM_ID_PATTERN.test(trimmed));
}

export function normalizeVerificationToken(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const contentMatch = trimmed.match(/content=["']([^"']+)["']/i);
  return (contentMatch ? contentMatch[1] : trimmed).trim();
}

export function getExternalSeoEnvConfig(): ExternalSeoEnvConfig {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return {
    siteUrl: (env.VITE_SITE_URL ?? '').trim(),
    googleVerification: normalizeVerificationToken(env.VITE_GOOGLE_SITE_VERIFICATION),
    bingVerification: normalizeVerificationToken(env.VITE_BING_SITE_VERIFICATION),
    gtmContainerId: (env.VITE_GTM_ID ?? '').trim(),
    ga4MeasurementId: (env.VITE_GA4_MEASUREMENT_ID ?? '').trim(),
    clarityProjectId: (env.VITE_CLARITY_PROJECT_ID ?? '').trim(),
    gbpProfileUrl: (env.VITE_GBP_PROFILE_URL ?? '').trim(),
  };
}

/**
 * Idempotently loads the Google Tag Manager container script if a valid GTM ID
 * is provided and index.html has not already injected it.
 */
export function ensureGtmScriptLoaded(gtmId: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const cleanId = gtmId.trim();
  if (!isValidGtmContainerId(cleanId)) return false;

  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];

  if (document.getElementById('tiyaso-gtm-loader')) {
    return true;
  }

  w.dataLayer.push({
    'gtm.start': new Date().getTime(),
    event: 'gtm.js',
  });

  const script = document.createElement('script');
  script.id = 'tiyaso-gtm-loader';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(cleanId)}`;
  document.head.appendChild(script);
  return true;
}

/**
 * Safely pushes a structured event onto window.dataLayer (or a custom target array for testing).
 */
export function pushDataLayerEvent(
  eventName: string,
  params: Record<string, unknown> = {},
  targetDataLayer?: Record<string, unknown>[]
): boolean {
  const cleanEvent = eventName.trim();
  if (!cleanEvent) return false;

  const payload: Record<string, unknown> = {
    event: cleanEvent,
    timestamp: new Date().toISOString(),
    ...params,
  };

  if (targetDataLayer) {
    targetDataLayer.push(payload);
    return true;
  }

  if (typeof window === 'undefined') return false;
  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push(payload);
  return true;
}

function upsertVerificationMeta(name: string, content: string): void {
  if (!content || typeof document === 'undefined') return;
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

let analyticsBootstrapped = false;

/**
 * Bootstraps search verification meta tags and opt-in GA4 / Clarity scripts once.
 */
export function initializeExternalSeoIntegrations(): void {
  if (typeof window === 'undefined' || analyticsBootstrapped) return;
  analyticsBootstrapped = true;

  const cfg = getExternalSeoEnvConfig();

  if (cfg.googleVerification) {
    upsertVerificationMeta('google-site-verification', cfg.googleVerification);
  }
  if (cfg.bingVerification) {
    upsertVerificationMeta('msvalidate.01', cfg.bingVerification);
  }

  // Google Analytics 4 — only loads when a valid G-XXXXXXXXXX Measurement ID is configured
  if (cfg.ga4MeasurementId && GA4_ID_PATTERN.test(cfg.ga4MeasurementId)) {
    const existing = document.getElementById('tiyaso-ga4-loader');
    if (!existing) {
      const loader = document.createElement('script');
      loader.id = 'tiyaso-ga4-loader';
      loader.async = true;
      loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4MeasurementId)}`;
      document.head.appendChild(loader);

      const w = window as unknown as {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };
      w.gtag('js', new Date());
      w.gtag('config', cfg.ga4MeasurementId, {
        anonymize_ip: true,
        send_page_view: false,
      });
    }
  }

  // Microsoft Clarity — only loads when a valid project ID is configured
  if (cfg.clarityProjectId && CLARITY_ID_PATTERN.test(cfg.clarityProjectId)) {
    const existing = document.getElementById('tiyaso-clarity-loader');
    if (!existing) {
      const w = window as unknown as Record<string, unknown>;
      w.clarity =
        w.clarity ||
        function clarityProxy(...args: unknown[]) {
          const fn = w.clarity as { q?: unknown[] };
          fn.q = fn.q || [];
          fn.q.push(args);
        };
      const script = document.createElement('script');
      script.id = 'tiyaso-clarity-loader';
      script.async = true;
      script.src = `https://www.clarity.ms/tag/${encodeURIComponent(cfg.clarityProjectId)}`;
      document.head.appendChild(script);
    }
  }
}

/**
 * Fires a GA4 SPA page_view event if and only if GA4 has been initialized with a valid ID.
 */
export function trackSpaPageView(pathname: string, title: string): void {
  if (typeof window === 'undefined') return;
  const cfg = getExternalSeoEnvConfig();
  if (!cfg.ga4MeasurementId || !GA4_ID_PATTERN.test(cfg.ga4MeasurementId)) return;
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('event', 'page_view', {
      page_path: pathname,
      page_title: title,
    });
  }
}
