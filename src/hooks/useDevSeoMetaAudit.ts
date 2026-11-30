import { useEffect } from 'react';
import {
  auditRouteSeoMeta,
  formatSeoAuditWarningMessage,
  isMainPublicSeoRoute,
} from '../utils/seoAudit';

/**
 * Development-only hook that inspects document.head after route navigation
 * and warns in the browser console if any main public page route is missing
 * essential <meta name="description">, <meta property="og:description">,
 * or <meta property="og:image"> tags.
 */
export function useDevSeoMetaAudit(
  pathname: string,
  auditRevision?: string | number
): void {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (typeof document === 'undefined' || !isMainPublicSeoRoute(pathname)) {
      return;
    }

    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;

      const description = document.head
        .querySelector<HTMLMetaElement>('meta[name="description"]')
        ?.getAttribute('content');
      const ogDescription = document.head
        .querySelector<HTMLMetaElement>('meta[property="og:description"]')
        ?.getAttribute('content');
      const ogImage = document.head
        .querySelector<HTMLMetaElement>('meta[property="og:image"]')
        ?.getAttribute('content');

      const warnings = auditRouteSeoMeta(pathname, {
        description,
        ogDescription,
        ogImage,
      });

      if (warnings.length > 0) {
        console.warn(formatSeoAuditWarningMessage(pathname, warnings));
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [pathname, auditRevision]);
}
