import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import {
  DEFAULT_GTM_CONTAINER_ID,
  type SearchAnalyticsParams,
  type SearchResultSelectParams,
  ensureGtmScriptLoaded,
  getExternalSeoEnvConfig,
  isValidGtmContainerId,
  pushDataLayerEvent,
  pushSearchResultSelectEvent,
  pushSearchTermEvent,
} from '../utils/analytics';
import {
  type WebVitalMeasurement,
  pushWebVitalToDataLayer,
} from '../utils/webVitals';

export type GtmLeadEventType =
  | 'package_enquiry'
  | 'contact_inquiry'
  | 'consultation_booking'
  | 'newsletter_signup';

export interface GtmContextValue {
  /** Active validated GTM container ID (e.g. GTM-XXXXXXX), or empty string if unconfigured. */
  gtmId: string;
  /** True when a valid GTM container ID is active. */
  isEnabled: boolean;
  /** Pushes any custom event payload into window.dataLayer. */
  pushEvent: (eventName: string, params?: Record<string, unknown>) => boolean;
  /** Pushes an SPA virtual page_view event to GTM dataLayer. */
  trackPageView: (pathname: string, pageTitle?: string) => boolean;
  /** Pushes a standardized lead/conversion event to GTM dataLayer. */
  trackLeadEvent: (
    leadType: GtmLeadEventType,
    details?: Record<string, unknown>
  ) => boolean;
  /** Pushes a standardized CTA / navigation interaction event to GTM dataLayer. */
  trackCtaClick: (
    label: string,
    location: string,
    metadata?: Record<string, unknown>
  ) => boolean;
  /** Pushes a standardized site-search term event to GTM dataLayer. */
  trackSearch: (params: SearchAnalyticsParams) => boolean;
  /** Pushes a search result selection / booking click event to GTM dataLayer. */
  trackSearchResultSelect: (params: SearchResultSelectParams) => boolean;
  /** Pushes a Core Web Vitals (LCP / FID) timing event to GTM dataLayer. */
  trackWebVital: (measurement: WebVitalMeasurement) => boolean;
}

const GtmContext = createContext<GtmContextValue | null>(null);

export interface GtmProviderProps {
  /** Optional explicit GTM container ID override; defaults to VITE_GTM_ID env var. */
  gtmId?: string;
  children: React.ReactNode;
}

/**
 * Application-wide Google Tag Manager provider.
 * Ensures window.dataLayer is initialized, idempotently loads GTM when a valid
 * container ID is configured, and exposes typed event-tracking helpers via useGtm().
 */
export function GtmProvider({ gtmId: explicitGtmId, children }: GtmProviderProps) {
  const resolvedGtmId = useMemo(() => {
    const candidate = (
      explicitGtmId ??
      (getExternalSeoEnvConfig().gtmContainerId || DEFAULT_GTM_CONTAINER_ID)
    ).trim();
    return isValidGtmContainerId(candidate) ? candidate : '';
  }, [explicitGtmId]);

  const isEnabled = Boolean(resolvedGtmId);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
    w.dataLayer = w.dataLayer || [];
    if (resolvedGtmId) {
      ensureGtmScriptLoaded(resolvedGtmId);
    }
  }, [resolvedGtmId]);

  const pushEvent = useCallback(
    (eventName: string, params: Record<string, unknown> = {}): boolean => {
      return pushDataLayerEvent(eventName, {
        ...params,
        ...(resolvedGtmId ? { gtm_container_id: resolvedGtmId } : {}),
      });
    },
    [resolvedGtmId]
  );

  const trackPageView = useCallback(
    (pathname: string, pageTitle?: string): boolean => {
      return pushEvent('virtual_page_view', {
        page_path: pathname,
        page_title:
          pageTitle ?? (typeof document !== 'undefined' ? document.title : ''),
        page_location:
          typeof window !== 'undefined' ? window.location.href : pathname,
      });
    },
    [pushEvent]
  );

  const trackLeadEvent = useCallback(
    (
      leadType: GtmLeadEventType,
      details: Record<string, unknown> = {}
    ): boolean => {
      return pushEvent('generate_lead', {
        lead_type: leadType,
        ...details,
      });
    },
    [pushEvent]
  );

  const trackCtaClick = useCallback(
    (
      label: string,
      location: string,
      metadata: Record<string, unknown> = {}
    ): boolean => {
      return pushEvent('cta_click', {
        cta_label: label,
        cta_location: location,
        ...metadata,
      });
    },
    [pushEvent]
  );

  const trackSearch = useCallback(
    (params: SearchAnalyticsParams): boolean => {
      return pushSearchTermEvent({
        ...params,
        extra: {
          ...(params.extra ?? {}),
          ...(resolvedGtmId ? { gtm_container_id: resolvedGtmId } : {}),
        },
      });
    },
    [resolvedGtmId]
  );

  const trackSearchResultSelect = useCallback(
    (params: SearchResultSelectParams): boolean => {
      return pushSearchResultSelectEvent({
        ...params,
        extra: {
          ...(params.extra ?? {}),
          ...(resolvedGtmId ? { gtm_container_id: resolvedGtmId } : {}),
        },
      });
    },
    [resolvedGtmId]
  );

  const trackWebVital = useCallback(
    (measurement: WebVitalMeasurement): boolean => {
      return pushWebVitalToDataLayer(measurement, {
        ...(resolvedGtmId ? { gtm_container_id: resolvedGtmId } : {}),
      });
    },
    [resolvedGtmId]
  );

  const value = useMemo<GtmContextValue>(
    () => ({
      gtmId: resolvedGtmId,
      isEnabled,
      pushEvent,
      trackPageView,
      trackLeadEvent,
      trackCtaClick,
      trackSearch,
      trackSearchResultSelect,
      trackWebVital,
    }),
    [
      resolvedGtmId,
      isEnabled,
      pushEvent,
      trackPageView,
      trackLeadEvent,
      trackCtaClick,
      trackSearch,
      trackSearchResultSelect,
      trackWebVital,
    ]
  );

  return <GtmContext.Provider value={value}>{children}</GtmContext.Provider>;
}

/**
 * Accesses the platform-wide Google Tag Manager event tracking helpers.
 */
export function useGtm(): GtmContextValue {
  const ctx = useContext(GtmContext);
  if (!ctx) {
    throw new Error('useGtm must be used within a GtmProvider');
  }
  return ctx;
}
