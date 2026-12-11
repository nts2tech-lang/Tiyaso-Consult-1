import fs from 'fs';
import path from 'path';

export interface CrawledRouteEntry {
  path: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: string;
}

export interface SitemapGenerateOptions {
  siteUrl?: string;
  rootDir?: string;
  defaultLastMod?: string;
}

const DEFAULT_SITE_URL = 'https://tiyaso.com';

const EXCLUDED_ROUTE_PREFIXES = ['/admin', '/api', '/internal', '/preview'];

function isExcludedRoute(routePath: string): boolean {
  const normalized = routePath.toLowerCase();
  return EXCLUDED_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

function normalizeRoutePath(raw: string): string {
  const cleaned = raw.trim().split('?')[0].split('#')[0];
  if (!cleaned || cleaned === '/') return '/';
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

function resolveRouteSeoDefaults(routePath: string): {
  changefreq: CrawledRouteEntry['changefreq'];
  priority: string;
} {
  if (routePath === '/') {
    return { changefreq: 'weekly', priority: '1.0' };
  }
  if (
    routePath === '/services' ||
    routePath === '/packages' ||
    routePath === '/shop' ||
    routePath.startsWith('/services/')
  ) {
    return { changefreq: 'weekly', priority: '0.9' };
  }
  if (routePath === '/blog') {
    return { changefreq: 'weekly', priority: '0.8' };
  }
  if (routePath === '/about' || routePath === '/contact') {
    return { changefreq: 'monthly', priority: '0.8' };
  }
  if (routePath.startsWith('/blog/')) {
    return { changefreq: 'monthly', priority: '0.7' };
  }
  if (
    routePath === '/privacy-policy' ||
    routePath === '/terms-and-conditions'
  ) {
    return { changefreq: 'yearly', priority: '0.5' };
  }
  return { changefreq: 'monthly', priority: '0.7' };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Crawls application source files (`src/utils/seo.ts`, `src/App.tsx`, and
 * `src/data/catalog.ts`) to automatically discover all indexable static routes
 * and published blog post routes, excluding private routes such as `/admin`.
 */
export function crawlAppRoutes(
  rootDir: string = process.cwd(),
  defaultLastMod: string = new Date().toISOString().slice(0, 10)
): CrawledRouteEntry[] {
  const routeMap = new Map<string, CrawledRouteEntry>();

  const registerRoute = (rawPath: string, lastmod: string = defaultLastMod) => {
    const normalized = normalizeRoutePath(rawPath);
    if (isExcludedRoute(normalized)) return;
    if (routeMap.has(normalized)) return;
    const { changefreq, priority } = resolveRouteSeoDefaults(normalized);
    routeMap.set(normalized, {
      path: normalized,
      lastmod: (lastmod || defaultLastMod).slice(0, 10),
      changefreq,
      priority,
    });
  };

  // Always ensure root route is included first
  registerRoute('/');

  // 1. Crawl STATIC_ROUTES from src/utils/seo.ts
  const seoFile = path.join(rootDir, 'src/utils/seo.ts');
  if (fs.existsSync(seoFile)) {
    const seoSource = fs.readFileSync(seoFile, 'utf-8');
    const staticBlockMatch = seoSource.match(
      /export\s+const\s+STATIC_ROUTES[\s\S]*?=\s*\[([\s\S]*?)\];/
    );
    if (staticBlockMatch) {
      const routeLiteralRegex = /['"](\/[^'"]*)['"]/g;
      let match: RegExpExecArray | null;
      while ((match = routeLiteralRegex.exec(staticBlockMatch[1])) !== null) {
        registerRoute(match[1]);
      }
    }
  }

  // 2. Crawl switch-case routes declared in src/App.tsx
  const appFile = path.join(rootDir, 'src/App.tsx');
  if (fs.existsSync(appFile)) {
    const appSource = fs.readFileSync(appFile, 'utf-8');
    const caseRouteRegex = /case\s+['"](\/[^'"]*)['"]\s*:/g;
    let match: RegExpExecArray | null;
    while ((match = caseRouteRegex.exec(appSource)) !== null) {
      registerRoute(match[1]);
    }
  }

  // 3. Crawl published blog post routes from src/data/catalog.ts
  const catalogFile = path.join(rootDir, 'src/data/catalog.ts');
  if (fs.existsSync(catalogFile)) {
    const catalogSource = fs.readFileSync(catalogFile, 'utf-8');
    const blogSectionIdx = catalogSource.indexOf('export const INITIAL_BLOG_POSTS');
    if (blogSectionIdx !== -1) {
      const blogSection = catalogSource.slice(blogSectionIdx);
      const nextExportIdx = blogSection.indexOf('\nexport const ', 20);
      const blogBlock =
        nextExportIdx !== -1 ? blogSection.slice(0, nextExportIdx) : blogSection;

      // Split into individual post object chunks starting at `id:`
      const chunks = blogBlock.split(/\bid\s*:\s*['"][^'"]+['"]/);
      for (const chunk of chunks.slice(1)) {
        const slugMatch = chunk.match(/\bslug\s*:\s*['"]([a-z0-9-]+)['"]/i);
        if (!slugMatch) continue;
        const publishedMatch = chunk.match(/\bpublished\s*:\s*(true|false)/);
        if (publishedMatch && publishedMatch[1] === 'false') continue;

        const updatedMatch = chunk.match(
          /\bupdatedAt\s*:\s*['"](\d{4}-\d{2}-\d{2})/
        );
        const publishedAtMatch = chunk.match(
          /\bpublishedAt\s*:\s*['"](\d{4}-\d{2}-\d{2})/
        );
        const lastmod =
          updatedMatch?.[1] || publishedAtMatch?.[1] || defaultLastMod;

        registerRoute(`/blog/${slugMatch[1]}`, lastmod);
      }
    }
  }

  return Array.from(routeMap.values());
}

/**
 * Generates a valid Sitemaps.org 0.9 XML document from automatically crawled
 * application routes.
 */
export function generateSitemapXml(options: SitemapGenerateOptions = {}): string {
  const cleanSiteUrl = (options.siteUrl || DEFAULT_SITE_URL)
    .trim()
    .replace(/\/+$/, '');
  const baseUrl = /^https?:\/\//i.test(cleanSiteUrl)
    ? cleanSiteUrl
    : DEFAULT_SITE_URL;

  const entries = crawlAppRoutes(options.rootDir, options.defaultLastMod);

  const urlNodes = entries.map((entry) => {
    const loc = entry.path === '/' ? `${baseUrl}/` : `${baseUrl}${entry.path}`;
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}
