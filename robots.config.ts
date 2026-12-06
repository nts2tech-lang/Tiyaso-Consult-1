/**
 * Declarative robots.txt configuration for TiyaSo Advisory Consultation
 * (Powered by Tiyaso Pvt Ltd).
 *
 * Used by Vite (vite.config.ts) to:
 *  1. Serve GET /robots.txt directly during development and preview with
 *     `Content-Type: text/plain; charset=utf-8`.
 *  2. Generate dist/robots.txt during production builds (`npm run build`).
 */

export interface RobotsRuleGroup {
  userAgent: string;
  allow: string[];
  disallow: string[];
  crawlDelay?: number;
}

export interface RobotsConfig {
  siteName: string;
  defaultSiteUrl: string;
  sitemapPath: string;
  adminExclusions: string[];
  internalTestExclusions: string[];
  publicAllowPaths: string[];
  aiSearchUserAgents: string[];
  extraGroups?: RobotsRuleGroup[];
}

export const ROBOTS_CONFIG: RobotsConfig = {
  siteName: 'TiyaSo Advisory Consultation (Powered by Tiyaso Pvt Ltd)',
  defaultSiteUrl: 'https://tiyaso.com',
  sitemapPath: '/sitemap.xml',
  publicAllowPaths: ['/'],
  adminExclusions: ['/admin', '/admin/'],
  internalTestExclusions: [
    '/test',
    '/test/',
    '/tests/',
    '/__test__/',
    '/__tests__/',
    '/internal/',
    '/debug/',
    '/staging/',
    '/preview/',
    '/api/internal/',
  ],
  aiSearchUserAgents: [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'PerplexityBot',
    'ClaudeBot',
    'Claude-SearchBot',
    'Anthropic-AI',
    'Google-Extended',
    'Applebot-Extended',
    'DuckAssistBot',
  ],
};

function normalizeSiteUrl(rawUrl?: string, fallback = ROBOTS_CONFIG.defaultSiteUrl): string {
  const candidate = (rawUrl || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/(?:www\.)?tiyaso\.com$/i.test(candidate)) {
    return 'https://tiyaso.com';
  }
  if (candidate && /^https?:\/\/[^/\s]+/i.test(candidate)) {
    return candidate;
  }
  return fallback.replace(/\/+$/, '');
}

function normalizePathRule(rule: string): string {
  const trimmed = rule.trim();
  if (!trimmed) return '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function dedupeRules(rules: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const r of rules) {
    const normalized = normalizePathRule(r);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

/**
 * Generates an RFC 9309-compliant robots.txt string from ROBOTS_CONFIG.
 * Allows indexing of all public pages while excluding admin routes and internal test paths.
 */
export function generateRobotsTxt(
  config: RobotsConfig = ROBOTS_CONFIG,
  options?: { siteUrl?: string }
): string {
  const baseUrl = normalizeSiteUrl(options?.siteUrl, config.defaultSiteUrl);
  const sitemapPath = normalizePathRule(config.sitemapPath || '/sitemap.xml');
  const sitemapUrl = `${baseUrl}${sitemapPath}`;

  const allows = dedupeRules(config.publicAllowPaths);
  const disallows = dedupeRules([
    ...config.adminExclusions,
    ...config.internalTestExclusions,
  ]);

  const groups: RobotsRuleGroup[] = [
    {
      userAgent: '*',
      allow: allows,
      disallow: disallows,
    },
    ...config.aiSearchUserAgents.map((agent) => ({
      userAgent: agent,
      allow: allows,
      disallow: disallows,
    })),
    ...(config.extraGroups ?? []),
  ];

  const lines: string[] = [
    `# robots.txt for ${config.siteName}`,
    '# Generated from robots.config.ts',
    '# Allows indexing of all public consulting pages, blog guides, and /llms.txt,',
    '# while excluding private admin routes and internal test paths.',
    '',
  ];

  groups.forEach((group, idx) => {
    if (idx === 1 && config.aiSearchUserAgents.length > 0) {
      lines.push('# Explicit allow for search engines & AI answer/citation crawlers on public content');
    }
    lines.push(`User-agent: ${group.userAgent}`);
    for (const allowPath of dedupeRules(group.allow)) {
      lines.push(`Allow: ${allowPath}`);
    }
    for (const disallowPath of dedupeRules(group.disallow)) {
      lines.push(`Disallow: ${disallowPath}`);
    }
    if (typeof group.crawlDelay === 'number' && group.crawlDelay > 0) {
      lines.push(`Crawl-delay: ${group.crawlDelay}`);
    }
    lines.push('');
  });

  lines.push(`Sitemap: ${sitemapUrl}`);
  lines.push(`# RSS 2.0 Syndication Feed: ${baseUrl}/rss.xml`);
  lines.push(`# AI Knowledge Index (llmstxt.org): ${baseUrl}/llms.txt`);
  lines.push(`# Full AI Reference: ${baseUrl}/llms-full.txt`);
  lines.push('');

  return lines.join('\n');
}

export default ROBOTS_CONFIG;
