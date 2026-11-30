import { useEffect } from 'react';
import {
  auditRouteSeoMeta,
  formatSeoAuditWarningMessage,
  isMainPublicSeoRoute,
  type SeoAuditWarning,
} from '../utils/seoAudit';

export interface UseSeoMetaValidatorOptions {
  /** Current route pathname (defaults to `window.location.pathname`). */
  pathname?: string;
  /** Optional revision token to re-run validation after async metadata updates. */
  revision?: string | number;
  /** Optional custom warning handler (defaults to `console.warn`). */
  onWarn?: (message: string, warnings: SeoAuditWarning[]) => void;
}

/**
 * Inspects `document.head` for essential SEO meta tags (`description`,
 * `og:description`, and `og:image`) and returns any validation warnings.
 */
export function validateDocumentHeadSeoMeta(
  pathname: string,
  head: Pick<Document['head'], 'querySelector'> = document.head
): SeoAuditWarning[] {
  const description = head
    .querySelector<HTMLMetaElement>('meta[name="description"]')
    ?.getAttribute('content');
  const ogDescription = head
    .querySelector<HTMLMetaElement>('meta[property="og:description"]')
    ?.getAttribute('content');
  const ogImage = head
    .querySelector<HTMLMetaElement>('meta[property="og:image"]')
    ?.getAttribute('content');

  return auditRouteSeoMeta(pathname, {
    description,
    ogDescription,
    ogImage,
  });
}

/**
 * Development-only custom hook that inspects `document.head` on the active route
 * and warns in the browser console if `description`, `og:description`, or `og:image`
 * meta tags are missing or invalid.
 */
export function useSeoMetaValidator(
  pathnameOrOptions?: string | UseSeoMetaValidatorOptions,
  revisionArg?: string | number
): void {
  const options: UseSeoMetaValidatorOptions =
    typeof pathnameOrOptions === 'string'
      ? { pathname: pathnameOrOptions, revision: revisionArg }
      : (pathnameOrOptions ?? {});

  const resolvedPathname =
    options.pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  const revision = options.revision;
  const onWarn = options.onWarn;

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (typeof document === 'undefined' || !isMainPublicSeoRoute(resolvedPathname)) {
      return;
    }

    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;

      const warnings = validateDocumentHeadSeoMeta(resolvedPathname, document.head);
      if (warnings.length > 0) {
        const message = formatSeoAuditWarningMessage(resolvedPathname, warnings);
        if (onWarn) {
          onWarn(message, warnings);
        } else {
          console.warn(message);
        }
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [resolvedPathname, revision, onWarn]);
}

export default useSeoMetaValidator;
