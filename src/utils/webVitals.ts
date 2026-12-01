import { pushDataLayerEvent } from './analytics';
import {
  type HeroViewportTier,
  classifyHeroViewportTier,
} from './heroImageLoader';

export type WebVitalMetricName = 'LCP' | 'FID';
export type WebVitalRating = 'good' | 'needs-improvement' | 'poor';

export const WEB_VITAL_THRESHOLDS: Record<
  WebVitalMetricName,
  { good: number; needsImprovement: number }
> = {
  LCP: { good: 2500, needsImprovement: 4000 },
  FID: { good: 100, needsImprovement: 300 },
};

export interface WebVitalMeasurement {
  name: WebVitalMetricName;
  /** Metric timing in milliseconds (rounded) */
  value: number;
  /** Google Core Web Vitals threshold rating */
  rating: WebVitalRating;
  /** Unique observation ID for deduplication in GTM / GA4 */
  id: string;
  /** Route pathname where the timing was recorded */
  pagePath: string;
  /** Viewport classification ('mobile' | 'tablet' | 'desktop') */
  viewportTier?: HeroViewportTier;
  /** Browser navigation type ('navigate' | 'reload' | 'back_forward' | 'prerender') */
  navigationType?: string;
  /** Short diagnostic descriptor (e.g. LCP element tag or FID input event name) */
  target?: string;
  /** Privacy-safe LCP asset pathname (query & hash stripped) */
  resourceUrl?: string;
}

/**
 * Rates an LCP or FID millisecond value according to Google Core Web Vitals thresholds.
 */
export function classifyWebVitalRating(
  name: WebVitalMetricName,
  valueMs: number
): WebVitalRating {
  const safeValue = Number.isFinite(valueMs) && valueMs >= 0 ? valueMs : 0;
  const threshold = WEB_VITAL_THRESHOLDS[name];
  if (safeValue <= threshold.good) return 'good';
  if (safeValue <= threshold.needsImprovement) return 'needs-improvement';
  return 'poor';
}

/**
 * Extracts LCP milliseconds from a LargestContentfulPaint-compatible performance entry.
 */
export function computeLcpFromEntry(entry: {
  startTime?: number;
  renderTime?: number;
  loadTime?: number;
}): number | null {
  const candidate =
    typeof entry.startTime === 'number' && entry.startTime > 0
      ? entry.startTime
      : typeof entry.renderTime === 'number' && entry.renderTime > 0
        ? entry.renderTime
        : typeof entry.loadTime === 'number' && entry.loadTime > 0
          ? entry.loadTime
          : null;

  if (candidate === null || !Number.isFinite(candidate) || candidate < 0) {
    return null;
  }

  return Math.round(candidate);
}

/**
 * Computes First Input Delay (processingStart - startTime) in milliseconds.
 */
export function computeFidFromEntry(entry: {
  processingStart?: number;
  startTime?: number;
}): number | null {
  if (
    typeof entry.processingStart !== 'number' ||
    typeof entry.startTime !== 'number' ||
    !Number.isFinite(entry.processingStart) ||
    !Number.isFinite(entry.startTime)
  ) {
    return null;
  }

  const delay = entry.processingStart - entry.startTime;
  if (delay < 0) return null;
  return Math.round(delay * 100) / 100;
}

/**
 * Produces a compact, privacy-safe descriptor for the LCP DOM element.
 */
export function describeLcpElement(
  el: Element | null | undefined
): string | undefined {
  if (!el || !el.tagName) return undefined;
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id.trim().slice(0, 32)}` : '';
  return `${tag}${id}`.slice(0, 64);
}

/**
 * Strips query parameters and hashes from a resource URL before sending to analytics.
 */
export function sanitizeResourcePath(
  rawUrl: string | undefined
): string | undefined {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || trimmed.startsWith('data:')) return undefined;
  try {
    const parsed = new URL(trimmed, 'https://tiyaso.com');
    return parsed.pathname.slice(0, 160);
  } catch {
    return trimmed.split('?')[0].split('#')[0].slice(0, 160) || undefined;
  }
}

/**
 * Generates a unique observation identifier for a single Core Web Vital sample.
 */
export function createWebVitalId(name: WebVitalMetricName): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `v1-${name.toLowerCase()}-${Date.now()}-${randomPart}`;
}

/**
 * Pushes a structured `web_vital` event (LCP or FID) onto the GTM dataLayer.
 */
export function pushWebVitalToDataLayer(
  measurement: WebVitalMeasurement,
  extra: Record<string, unknown> = {},
  targetDataLayer?: Record<string, unknown>[]
): boolean {
  if (!Number.isFinite(measurement.value) || measurement.value < 0) {
    return false;
  }

  return pushDataLayerEvent(
    'web_vital',
    {
      metric_name: measurement.name,
      metric_value: measurement.value,
      metric_rating: measurement.rating,
      metric_id: measurement.id,
      metric_unit: 'ms',
      page_path: measurement.pagePath || '/',
      ...(measurement.viewportTier ? { viewport_tier: measurement.viewportTier } : {}),
      ...(measurement.navigationType ? { navigation_type: measurement.navigationType } : {}),
      ...(measurement.target ? { metric_target: measurement.target } : {}),
      ...(measurement.resourceUrl ? { metric_resource: measurement.resourceUrl } : {}),
      ...extra,
    },
    targetDataLayer
  );
}

interface LargestContentfulPaintEntry extends PerformanceEntry {
  renderTime?: number;
  loadTime?: number;
  element?: Element | null;
  url?: string;
}

interface FirstInputPerformanceEntry extends PerformanceEntry {
  processingStart: number;
}

function getNavigationType(): string | undefined {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
    return undefined;
  }
  try {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return navEntries[0]?.type;
  } catch {
    return undefined;
  }
}

export interface WebVitalsLoggerOptions {
  /** Callback invoked once for LCP and once for FID when measured */
  onMetric: (measurement: WebVitalMeasurement) => void;
  /** Optional fallback timeout (ms) to flush LCP if user never interacts or hides tab (default: 10000ms) */
  lcpSettleTimeoutMs?: number;
}

/**
 * Starts native browser PerformanceObservers for Largest Contentful Paint (LCP)
 * and First Input Delay (FID). Automatically finalizes LCP on first interaction,
 * page visibility change, or settle timeout, and cleans up all observers cleanly.
 */
export function startWebVitalsLogger(
  options: WebVitalsLoggerOptions
): () => void {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof PerformanceObserver === 'undefined'
  ) {
    return () => {};
  }

  const { onMetric, lcpSettleTimeoutMs = 10_000 } = options;
  const navigationType = getNavigationType();
  const getCurrentPath = () => window.location.pathname || '/';
  const getViewportTier = (): HeroViewportTier =>
    classifyHeroViewportTier(window.innerWidth || 1280);

  let lcpReported = false;
  let fidReported = false;
  let latestLcpEntry: LargestContentfulPaintEntry | null = null;
  let lcpObserver: PerformanceObserver | null = null;
  let fidObserver: PerformanceObserver | null = null;
  let settleTimer: number | null = null;

  const finalizeLcp = () => {
    if (lcpReported) return;
    if (lcpObserver && typeof lcpObserver.takeRecords === 'function') {
      const remaining = lcpObserver.takeRecords() as LargestContentfulPaintEntry[];
      if (remaining.length > 0) {
        latestLcpEntry = remaining[remaining.length - 1];
      }
    }

    if (!latestLcpEntry) return;

    const value = computeLcpFromEntry(latestLcpEntry);
    if (value === null) return;

    lcpReported = true;
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
    lcpObserver?.disconnect();
    lcpObserver = null;

    onMetric({
      name: 'LCP',
      value,
      rating: classifyWebVitalRating('LCP', value),
      id: createWebVitalId('LCP'),
      pagePath: getCurrentPath(),
      viewportTier: getViewportTier(),
      navigationType,
      target: describeLcpElement(latestLcpEntry.element),
      resourceUrl: sanitizeResourcePath(latestLcpEntry.url),
    });
  };

  // 1. Observe Largest Contentful Paint (LCP)
  try {
    lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries() as LargestContentfulPaintEntry[];
      if (entries.length > 0) {
        latestLcpEntry = entries[entries.length - 1];
      }
    });
    lcpObserver.observe({
      type: 'largest-contentful-paint',
      buffered: true,
    } as PerformanceObserverInit);
  } catch {
    lcpObserver = null;
  }

  // Finalize LCP on first user interaction or page backgrounding (per Web Vitals spec)
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      finalizeLcp();
    }
  };
  const handleFirstInteractionForLcp = () => {
    finalizeLcp();
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', finalizeLcp, { once: true });
  window.addEventListener('keydown', handleFirstInteractionForLcp, {
    once: true,
    capture: true,
    passive: true,
  });
  window.addEventListener('pointerdown', handleFirstInteractionForLcp, {
    once: true,
    capture: true,
    passive: true,
  });

  if (lcpSettleTimeoutMs > 0) {
    settleTimer = window.setTimeout(() => {
      finalizeLcp();
    }, lcpSettleTimeoutMs);
  }

  // 2. Observe First Input Delay (FID)
  try {
    fidObserver = new PerformanceObserver((list) => {
      if (fidReported) return;
      const entries = list.getEntries() as FirstInputPerformanceEntry[];
      const first = entries[0];
      if (!first) return;

      const value = computeFidFromEntry(first);
      if (value === null) return;

      fidReported = true;
      fidObserver?.disconnect();
      fidObserver = null;

      onMetric({
        name: 'FID',
        value,
        rating: classifyWebVitalRating('FID', value),
        id: createWebVitalId('FID'),
        pagePath: getCurrentPath(),
        viewportTier: getViewportTier(),
        navigationType,
        target: first.name || undefined,
      });
    });
    fidObserver.observe({
      type: 'first-input',
      buffered: true,
    } as PerformanceObserverInit);
  } catch {
    fidObserver = null;
  }

  return () => {
    if (settleTimer !== null) {
      window.clearTimeout(settleTimer);
      settleTimer = null;
    }
    lcpObserver?.disconnect();
    fidObserver?.disconnect();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pagehide', finalizeLcp);
    window.removeEventListener('keydown', handleFirstInteractionForLcp, true);
    window.removeEventListener('pointerdown', handleFirstInteractionForLcp, true);
  };
}
