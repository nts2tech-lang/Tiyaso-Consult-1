import { useEffect } from 'react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useGtm } from '../context/GtmProvider';
import { useSeoMetaValidator } from '../hooks/useSeoMetaValidator';
import {
  getExternalSeoEnvConfig,
  initializeExternalSeoIntegrations,
  trackSpaPageView,
} from '../utils/analytics';
import {
  buildPageSeoMeta,
  buildStructuredDataGraph,
  extractGeoMetaFromAddress,
  resolveCanonicalBaseUrl,
  serializeJsonLdSafe,
} from '../utils/seo';

const GRAPH_SCRIPT_ID = 'tiyaso-structured-data-graph';

function upsertMeta(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (tag) tag.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertAlternateHreflang(hreflang: string, href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>(
    `link[rel="alternate"][hreflang="${hreflang}"]`
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Centralized SEO, Open Graph, Twitter Card, Canonical, Robots, and Schema.org @graph
 * head manager for all routes (static pages, 4 vertical landing pages, blog articles,
 * private admin noindex, and 404).
 */
export function SeoHeadManager() {
  const {
    pathname,
    siteConfig,
    services,
    faqs,
    blogPosts,
    packages,
    packageCategories,
    digitalProducts,
  } = useAdvisory();
  const { trackPageView } = useGtm();

  useEffect(() => {
    initializeExternalSeoIntegrations();
  }, []);

  useEffect(() => {
    const envCfg = getExternalSeoEnvConfig();
    const baseUrl = resolveCanonicalBaseUrl(
      envCfg.siteUrl,
      typeof window !== 'undefined' ? window.location.origin : undefined
    );

    const meta = buildPageSeoMeta(pathname, {
      siteConfig,
      blogPosts,
      services,
      faqs,
      baseUrl,
    });

    document.documentElement.lang = 'en-IN';
    document.title = meta.title;

    const geo = extractGeoMetaFromAddress(siteConfig.officeAddress);
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots);
    upsertMeta('meta[name="keywords"]', 'name', 'keywords', meta.keywords);
    upsertMeta('meta[name="geo.region"]', 'name', 'geo.region', geo.geoRegion);
    upsertMeta('meta[name="geo.placename"]', 'name', 'geo.placename', geo.geoPlacename);

    upsertLink('canonical', meta.canonicalUrl);
    upsertAlternateHreflang('en-IN', meta.canonicalUrl);
    upsertAlternateHreflang('x-default', meta.canonicalUrl);

    // Open Graph metadata
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', meta.ogType);
    upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', meta.ogLocale);
    upsertMeta(
      'meta[property="og:site_name"]',
      'property',
      'og:site_name',
      siteConfig.brandName
    );
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta(
      'meta[property="og:description"]',
      'property',
      'og:description',
      meta.description
    );
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', meta.canonicalUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', meta.ogImage);
    upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.title);

    // Article-specific Open Graph tags when on /blog/:slug
    upsertMeta(
      'meta[property="article:published_time"]',
      'property',
      'article:published_time',
      meta.publishedTime ?? ''
    );
    upsertMeta(
      'meta[property="article:modified_time"]',
      'property',
      'article:modified_time',
      meta.modifiedTime ?? ''
    );
    upsertMeta(
      'meta[property="article:section"]',
      'property',
      'article:section',
      meta.articleSection ?? ''
    );

    // Twitter / X Card metadata
    upsertMeta(
      'meta[name="twitter:card"]',
      'name',
      'twitter:card',
      'summary_large_image'
    );
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      meta.description
    );
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', meta.ogImage);
    upsertMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', meta.title);

    // Unified Schema.org @graph JSON-LD (removes duplicate static fallback script if present)
    const staticFallback = document.getElementById('tiyaso-static-schema');
    if (staticFallback) {
      staticFallback.remove();
    }

    const graph = buildStructuredDataGraph(pathname, {
      siteConfig,
      services,
      faqs,
      blogPosts,
      packages,
      packageCategories,
      digitalProducts,
      baseUrl,
      gbpProfileUrl: envCfg.gbpProfileUrl || undefined,
    });

    let script = document.getElementById(GRAPH_SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = GRAPH_SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = serializeJsonLdSafe(graph);

    trackSpaPageView(pathname, meta.title);
    trackPageView(pathname, meta.title);
  }, [pathname, siteConfig, services, faqs, blogPosts, packages, packageCategories, digitalProducts, trackPageView]);

  useSeoMetaValidator(
    pathname,
    `${siteConfig.logoDataUrl}|${blogPosts.length}|${services.length}`
  );

  return null;
}
