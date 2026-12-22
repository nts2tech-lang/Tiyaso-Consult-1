import {
  DEFAULT_SITE_CONFIG,
  INITIAL_BLOG_POSTS,
  INITIAL_SERVICES,
  VERTICALS,
} from '../data/catalog';
import { INITIAL_FAQS } from '../data/faqs';
import { INITIAL_PACKAGES, INITIAL_PACKAGE_CATEGORIES } from '../data/packages';
import { INITIAL_DIGITAL_PRODUCTS } from '../data/shopProducts';
import { DIGITAL_INDIA_SETUPS } from '../data/digitalIndiaSetups';
import type { SiteConfig, VerticalSlug } from '../types/advisory';
import {
  buildHomepageCoreFaqs,
  buildPageSeoMeta,
  buildStructuredDataGraph,
  extractGeoMetaFromAddress,
  normalizePathname,
  parseAppRoute,
  resolveCanonicalBaseUrl,
  serializeJsonLdSafe,
} from './seo';
import { TIYASO_CIN, TIYASO_DIRECTOR_NAME } from './backlinkSeo';

export const PRODUCTION_CANONICAL_ORIGIN = 'https://tiyaso.com';

const ORDERED_VERTICAL_SLUGS: VerticalSlug[] = [
  'ngo-growth',
  'business-growth',
  'play-school',
  'election-campaign',
];

export interface ServerRenderedSeoResult {
  html: string;
  statusCode: number;
  xRobotsTag: string;
  canonicalUrl: string;
  title: string;
}

function escapeHtml(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Resolves the canonical public base URL for server-side SEO, sitemaps, robots.txt, and llms.txt.
 * Always prefers `https://tiyaso.com` in production (normalizing `www.tiyaso.com`).
 */
export function resolveServerCanonicalUrl(configuredUrl?: string): string {
  return resolveCanonicalBaseUrl(configuredUrl, PRODUCTION_CANONICAL_ORIGIN);
}

/**
 * Generates an llmstxt.org-compliant `/llms.txt` directory so AI answer engines
 * (ChatGPT Search, Perplexity, Gemini, Claude, Copilot) can discover, trust,
 * and cite TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) accurately.
 */
export function buildLlmsTxt(
  baseUrl: string = PRODUCTION_CANONICAL_ORIGIN,
  siteConfig: SiteConfig = DEFAULT_SITE_CONFIG
): string {
  const origin = resolveServerCanonicalUrl(baseUrl);
  const publishedPosts = INITIAL_BLOG_POSTS.filter((p) => p.published);
  const dynamicFaqs = buildHomepageCoreFaqs(siteConfig);
  const geo = extractGeoMetaFromAddress(siteConfig.officeAddress);

  const verticalLines = ORDERED_VERTICAL_SLUGS.map((slug) => {
    const v = VERTICALS[slug];
    const svcCount = INITIAL_SERVICES.filter((s) => s.vertical === slug && s.active).length;
    return `- [${v.title}](${origin}/services/${v.slug}): ${v.tagline} (${svcCount} services). ${v.description}`;
  });

  const blogLines = publishedPosts.map(
    (post) => `- [${post.title}](${origin}/blog/${post.slug}): ${post.excerpt}`
  );

  const publishedPkgs = INITIAL_PACKAGES.filter((p) => p.isPublished && p.isActive).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
  const packageSummaryLines = publishedPkgs.map(
    (pkg) =>
      `- **${pkg.name}** (${origin}/packages): ${pkg.shortDescription}`
  );
  const faqSummaryLines = dynamicFaqs.flatMap((faq) => [
    `- **Q: ${faq.question}**`,
    `  A: ${faq.answer}`,
  ]);

  return [
    `# ${siteConfig.brandName}`,
    '',
    `> ${siteConfig.brandName} — operated by **Tiyaso Private Limited** (**Tiyaso Pvt Ltd**, CIN: ${TIYASO_CIN}, ${origin}) — is an India-based multi-vertical consulting firm headquartered in ${geo.city}, ${geo.region}, delivering 270+ structured advisory services across NGO Growth & CSR Funding, Business Growth & GST/ITR/MCA Compliance, Play School & Montessori Setup, and Election Campaign & Political Consulting across India.`,
    '',
    '## Key Entity & Live Contact Facts',
    `- Brand & Aliases: TiyaSo Advisory Consultation, TiyaSo Advisory, TiyaSo, Tiyaso Pvt Ltd, Tiyaso Private Limited`,
    `- Legal Entity: Tiyaso Private Limited (Tiyaso Pvt Ltd) · CIN: ${TIYASO_CIN}`,
    `- Director: ${TIYASO_DIRECTOR_NAME}`,
    `- Official Website: ${origin}/`,
    `- Contact Page: ${origin}/contact`,
    `- Advisory Office: ${siteConfig.officeAddress}`,
    ...(siteConfig.regionalOffices ? [`- Regional Offices: ${siteConfig.regionalOffices}`] : []),
    `- Service Coverage: Pan-India (99% online delivery) across all Indian states`,
    `- Email: ${siteConfig.contactEmail}`,
    `- Phone: ${siteConfig.contactPhone}`,
    ...(siteConfig.whatsappNumber &&
    siteConfig.whatsappNumber.replace(/\D/g, '') !== siteConfig.contactPhone.replace(/\D/g, '')
      ? [`- WhatsApp Advisory Desk: ${siteConfig.whatsappNumber}`]
      : []),
    ...(siteConfig.workingHours ? [`- Working Hours: ${siteConfig.workingHours}`] : []),
    `- Languages: English & Hindi`,
    '',
    '## Core Practice Verticals',
    ...verticalLines,
    '',
    '## High-Intent Topic & Keyword Directory (India)',
    `- NGO Growth & CSR (${origin}/services/ngo-growth): NGO Registration India (Trust, Society, Section 8), NGO PAN & TAN, 12A & 80G Tax Exemption, NITI Aayog NGO Darpan, E-Anudan, MCA Form CSR-1, FCRA Registration, NGO Audit & ITR-7, CSR Funding Proposals, DPR Writing, Government Grant Applications.`,
    `- Business Growth & Compliance (${origin}/services/business-growth): Company Registration (Private Limited, LLP, OPC, Partnership), MOA/AOA/DSC, GST Registration & Return Filings, Income Tax ITR-1 to ITR-6, TDS/TCS, MCA/ROC Annual Compliance, MSME Udyam, Startup India DPIIT, ISO Certification, Trademark, FSSAI, IEC, GeM, ONDC, Franchise Setup, Business Address Delhi/Mumbai/Gurugram/Noida.`,
    `- Play School Setup (${origin}/services/play-school): Turnkey Play School Setup India, Montessori Preschool Franchise, NEP-Aligned Curriculum, Preschool Interiors, Teacher Training, Preschool ERP, Admission Marketing.`,
    `- Election Campaign Consulting (${origin}/services/election-campaign): Election Campaign Management India, Political Consulting, Constituency Research & Surveys, Booth Management, Manifesto Drafting, Candidate Branding, MCC-Compliant War Room Operations.`,
    '',
    '## Published Consulting Packages',
    ...packageSummaryLines,
    '',
    '## Quick Answers for Search & AI Citation',
    ...faqSummaryLines,
    '',
    '## Primary Pages',
    `- [Home](${origin}/): Overview of TiyaSo Advisory Consultation (Tiyaso Private Limited), 4 practice verticals, packages, FAQs, and consultation booking.`,
    `- [About Us](${origin}/about): Corporate overview of Tiyaso Private Limited / Tiyaso Pvt Ltd (CIN: ${TIYASO_CIN}), Director's Message from ${TIYASO_DIRECTOR_NAME}, institutional methodology, and pan-India delivery standards.`,
    `- [All Services](${origin}/services): Searchable directory of all 270+ consulting services across 4 verticals.`,
    `- [Digital India — Complete Setup](${origin}/services/digital-india): Turnkey setup for Digital Classrooms, Video Conference Rooms, Online Teaching & Video Creator Studios, Digital Advertising Boards, 3D Advertisement Panels for buildings, and Bulk Computer Setup for schools, colleges, offices & training centers.`,
    `- [Consulting Packages](${origin}/packages): NGO Service Packages, Business Starter/Pro/Pro Max Packages, and Election Campaign Packages.`,
    `- [Digital Shop](${origin}/shop): Ready-to-use PDF guides, editable NGO/Play School/MCA legal documents, financial models, and School/NGO ERP software with instant digital delivery.`,
    `- [News & Advisory Blog](${origin}/blog): Compliance playbooks on 12A/80G/CSR-1, GST/ITR/MCA compliance, Montessori preschool setup, MSME franchising, and election booth compliance.`,
    `- [Contact & Consultation Booking](${origin}/contact): Live office address, phone, WhatsApp, email, and consultation booking for any vertical.`,
    '',
    '## Featured Guides & Playbooks',
    ...blogLines,
    '',
    '## Full Knowledge Base & Syndication',
    `- [Complete Services, FAQs, Packages & Articles Reference](${origin}/llms-full.txt)`,
    `- [RSS 2.0 Syndication Feed](${origin}/rss.xml)`,
    `- [XML Sitemap](${origin}/sitemap.xml)`,
    '',
  ].join('\n');
}

/**
 * Generates a standards-compliant RSS 2.0 + Atom self-link XML feed (`/rss.xml`)
 * covering published compliance playbooks and core advisory verticals for Google Discover,
 * AI search aggregators, and automatic white-hat content syndication backlinks.
 */
export function buildRssFeedXml(
  baseUrl: string = PRODUCTION_CANONICAL_ORIGIN,
  siteConfig: SiteConfig = DEFAULT_SITE_CONFIG
): string {
  const origin = resolveServerCanonicalUrl(baseUrl);
  const publishedPosts = INITIAL_BLOG_POSTS.filter((p) => p.published).sort(
    (a, b) => new Date(b.updatedAt || b.publishedAt).getTime() - new Date(a.updatedAt || a.publishedAt).getTime()
  );

  const escapeXml = (raw: string): string =>
    (raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const itemsXml = publishedPosts
    .map((post) => {
      const link = `${origin}/blog/${post.slug}`;
      const pubDate = new Date(post.publishedAt || post.updatedAt).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(post.category)}</category>`,
        `      <author>${escapeXml(`${siteConfig.contactEmail} (${post.author})`)}</author>`,
        `      <description>${escapeXml(post.excerpt)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const lastBuildDate =
    publishedPosts.length > 0
      ? new Date(publishedPosts[0].updatedAt || publishedPosts[0].publishedAt).toUTCString()
      : new Date().toUTCString();

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(`${siteConfig.brandName} — Compliance Playbooks & Advisory Insights`)}</title>`,
    `    <link>${escapeXml(`${origin}/blog`)}</link>`,
    `    <atom:link href="${escapeXml(`${origin}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(`Authoritative India playbooks by Tiyaso Private Limited (CIN: ${TIYASO_CIN}) covering NGO 12A/80G/CSR-1 funding, GST/ITR/MCA compliance, Montessori Play School setup, and Election Campaign management.`)}</description>`,
    '    <language>en-in</language>',
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

/**
 * Generates `/llms-full.txt` containing the full catalog of services, packages,
 * FAQs, and published playbooks for deep AI indexing and citation accuracy.
 */
export function buildLlmsFullTxt(
  baseUrl: string = PRODUCTION_CANONICAL_ORIGIN,
  siteConfig: SiteConfig = DEFAULT_SITE_CONFIG
): string {
  const origin = resolveServerCanonicalUrl(baseUrl);
  const sections: string[] = [
    buildLlmsTxt(origin, siteConfig).trim(),
    '',
    '---',
    '',
    '## Complete Service Catalog & Practice FAQs',
    '',
  ];

  for (const slug of ORDERED_VERTICAL_SLUGS) {
    const v = VERTICALS[slug];
    const vServices = INITIAL_SERVICES.filter((s) => s.vertical === slug && s.active).sort(
      (a, b) => a.number - b.number
    );
    const vFaqs = INITIAL_FAQS.filter((f) => f.vertical === slug && f.active).sort(
      (a, b) => a.order - b.order
    );

    sections.push(`### ${v.title} (${origin}/services/${v.slug})`);
    sections.push('');
    sections.push(v.quickAnswer || v.description);
    sections.push('');
    sections.push(`#### Services (${vServices.length})`);
    for (const svc of vServices) {
      sections.push(`- **${svc.title}**${svc.subCategory ? ` [${svc.subCategory}]` : ''}: ${svc.summary}`);
    }
    sections.push('');

    if (vFaqs.length > 0) {
      sections.push(`#### Frequently Asked Questions — ${v.shortTitle}`);
      for (const faq of vFaqs) {
        sections.push(`- **Q: ${faq.question}**`);
        sections.push(`  A: ${faq.answer}`);
      }
      sections.push('');
    }
  }

  const publishedPkgs = INITIAL_PACKAGES.filter((p) => p.isPublished && p.isActive).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
  if (publishedPkgs.length > 0) {
    sections.push(`## Consulting Packages & Deliverables (${origin}/packages)`);
    sections.push('');
    for (const pkg of publishedPkgs) {
      const priceLabel =
        pkg.pricingType !== 'contact' && typeof pkg.price === 'number' && pkg.price > 0
          ? `INR ${pkg.price.toLocaleString('en-IN')}`
          : 'Custom Quote / Contact Desk';
      const deliverables = pkg.features.map((f) => f.text).filter(Boolean);
      sections.push(`### ${pkg.name} (${priceLabel})`);
      sections.push(pkg.shortDescription);
      if (deliverables.length > 0) {
        sections.push(`Included Deliverables: ${deliverables.join(' · ')}`);
      }
      sections.push('');
    }
  }

  const publishedDigital = INITIAL_DIGITAL_PRODUCTS.filter(
    (p) => p.isPublished && p.isActive
  ).sort((a, b) => a.displayOrder - b.displayOrder);
  if (publishedDigital.length > 0) {
    sections.push(`## Digital Shop Products — PDFs, Documents & Software (${origin}/shop)`);
    sections.push('');
    for (const prod of publishedDigital) {
      sections.push(
        `### ${prod.title} (INR ${prod.price.toLocaleString('en-IN')} · ${prod.fileFormat} · ${prod.fileSize})`
      );
      sections.push(prod.shortDescription);
      if (prod.previewHighlights.length > 0) {
        sections.push(`Includes: ${prod.previewHighlights.join(' · ')}`);
      }
      sections.push('');
    }
  }

  const publishedPosts = INITIAL_BLOG_POSTS.filter((p) => p.published);
  if (publishedPosts.length > 0) {
    sections.push(`## Published Advisory Articles (${origin}/blog)`);
    sections.push('');
    for (const post of publishedPosts) {
      sections.push(`### ${post.title} (${origin}/blog/${post.slug})`);
      sections.push(`- Category: ${post.category} | Author: ${post.author} | Updated: ${post.updatedAt.slice(0, 10)}`);
      sections.push('');
      sections.push(post.excerpt);
      sections.push('');
      if (post.content && post.content.trim()) {
        sections.push(post.content.trim());
        sections.push('');
      }
      if (post.faqs && post.faqs.length > 0) {
        for (const faq of post.faqs) {
          sections.push(`- **Q: ${faq.question}** ${faq.answer}`);
        }
        sections.push('');
      }
    }
  }

  return sections.join('\n');
}

/**
 * Generates clean, crawl-ready semantic HTML for the requested route inside `<div id="root">`.
 * Zero-JS crawlers (OAI-SearchBot, PerplexityBot, ClaudeBot, social previewers, and initial
 * Googlebot HTML fetch) read real headings, copy, services, FAQs, and internal links immediately,
 * while React's `createRoot().render(<App />)` seamlessly replaces `#root` on client hydration.
 */
export function buildRouteSemanticHtml(
  pathname: string,
  baseUrl: string = PRODUCTION_CANONICAL_ORIGIN,
  siteConfig: SiteConfig = DEFAULT_SITE_CONFIG
): string {
  const normalized = normalizePathname(pathname);
  const origin = resolveServerCanonicalUrl(baseUrl);
  const publishedPosts = INITIAL_BLOG_POSTS.filter((p) => p.published);
  const parsed = parseAppRoute(
    normalized,
    publishedPosts.map((p) => p.slug)
  );
  const geo = extractGeoMetaFromAddress(siteConfig.officeAddress);
  const dynamicFaqs = buildHomepageCoreFaqs(siteConfig);

  const navHtml = [
    '<nav aria-label="Primary Navigation">',
    '<a href="/">Home</a> · ',
    '<a href="/services/ngo-growth">NGO Growth</a> · ',
    '<a href="/services/business-growth">Business Growth</a> · ',
    '<a href="/services/play-school">Play School Setup</a> · ',
    '<a href="/services/election-campaign">Election Campaign</a> · ',
    '<a href="/services/digital-india">Digital India</a> · ',
    '<a href="/services">All Services</a> · ',
    '<a href="/packages">Packages</a> · ',
    '<a href="/shop">Digital Shop</a> · ',
    '<a href="/blog">Blog</a> · ',
    '<a href="/about">About Us</a> · ',
    '<a href="/contact">Contact</a>',
    '</nav>',
  ].join('');

  const whatsappSuffix =
    siteConfig.whatsappNumber &&
    siteConfig.whatsappNumber.replace(/\D/g, '') !== siteConfig.contactPhone.replace(/\D/g, '')
      ? ` · WhatsApp: ${escapeHtml(siteConfig.whatsappNumber)}`
      : '';

  const footerHtml = [
    '<footer>',
    `<p>${escapeHtml(siteConfig.brandName)} — Powered by Tiyaso Private Limited (Tiyaso Pvt Ltd, CIN: ${escapeHtml(TIYASO_CIN)}) · ${escapeHtml(siteConfig.officeAddress)} · Email: ${escapeHtml(siteConfig.contactEmail)} · Phone: ${escapeHtml(siteConfig.contactPhone)}${whatsappSuffix}</p>`,
    '<p><a href="/contact">Contact Us</a> · <a href="/privacy-policy">Privacy Policy</a> · <a href="/terms-and-conditions">Terms &amp; Conditions</a> · <a href="/sitemap.xml">Sitemap</a> · <a href="/rss.xml">RSS Feed</a> · <a href="/llms.txt">LLMs Index</a></p>',
    '</footer>',
  ].join('');

  let bodyInner = '';

  if (parsed.kind === 'static' && parsed.staticRoute === '/admin') {
    return '<main data-ssr-fallback="admin"><h1>TiyaSo Admin Console</h1><p>Authorized administrators only.</p></main>';
  }

  if (parsed.kind === 'not-found') {
    bodyInner = [
      '<h1>Page Not Found (404)</h1>',
      `<p>The requested page (${escapeHtml(normalized)}) could not be found on ${escapeHtml(DEFAULT_SITE_CONFIG.brandName)}.</p>`,
      '<p><a href="/">Return to TiyaSo Homepage</a> or explore our <a href="/services">Consulting Services</a>.</p>',
    ].join('');
  } else if (parsed.kind === 'blog-post' && parsed.blogSlug) {
    const post = publishedPosts.find((p) => p.slug === parsed.blogSlug);
    if (post) {
      const paragraphs = (post.content || '')
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');
      const faqHtml =
        post.faqs && post.faqs.length > 0
          ? `<section><h2>Frequently Asked Questions</h2><dl>${post.faqs
              .map(
                (f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`
              )
              .join('')}</dl></section>`
          : '';
      bodyInner = [
        '<article>',
        `<h1>${escapeHtml(post.title)}</h1>`,
        `<p><strong>${escapeHtml(post.category)}</strong> · By ${escapeHtml(post.author)} · Updated ${escapeHtml(post.updatedAt.slice(0, 10))}</p>`,
        `<p>${escapeHtml(post.excerpt)}</p>`,
        paragraphs,
        faqHtml,
        '</article>',
      ].join('');
    }
  } else if (
    parsed.kind === 'static' &&
    parsed.staticRoute === '/services/digital-india'
  ) {
    bodyInner = [
      `<h1>Digital India — Complete Turnkey Setup — ${escapeHtml(siteConfig.brandName)}</h1>`,
      '<p>Complete end-to-end supply, installation, integration, and training for digital infrastructure across India.</p>',
      DIGITAL_INDIA_SETUPS.map(
        (s) =>
          `<section><h2>${escapeHtml(s.number)}. ${escapeHtml(s.title)}</h2><p>${escapeHtml(s.description)}</p><ul>${s.whatsIncluded
            .map((item) => `<li>${escapeHtml(item)}</li>`)
            .join('')}</ul></section>`
      ).join(''),
    ].join('');
  } else if (
    parsed.kind === 'static' &&
    parsed.staticRoute &&
    parsed.staticRoute.startsWith('/services/')
  ) {
    const slug = parsed.staticRoute.replace('/services/', '') as VerticalSlug;
    const v = VERTICALS[slug];
    if (v) {
      const vServices = INITIAL_SERVICES.filter((s) => s.vertical === slug && s.active).sort(
        (a, b) => a.number - b.number
      );
      const vFaqs = INITIAL_FAQS.filter((f) => f.vertical === slug && f.active).sort(
        (a, b) => a.order - b.order
      );
      bodyInner = [
        `<h1>${escapeHtml(v.title)} in India — ${escapeHtml(DEFAULT_SITE_CONFIG.brandName)}</h1>`,
        `<p>${escapeHtml(v.quickAnswer || v.description)}</p>`,
        `<p>${escapeHtml(v.aboutPractice)}</p>`,
        `<section><h2>${vServices.length} Core ${escapeHtml(v.shortTitle)} Services</h2><ul>`,
        vServices
          .map(
            (svc) =>
              `<li><strong>${escapeHtml(svc.title)}</strong>: ${escapeHtml(svc.summary)}</li>`
          )
          .join(''),
        '</ul></section>',
        vFaqs.length > 0
          ? `<section><h2>Frequently Asked Questions</h2><dl>${vFaqs
              .map(
                (f) => `<dt>${escapeHtml(f.question)}</dt><dd>${escapeHtml(f.answer)}</dd>`
              )
              .join('')}</dl></section>`
          : '',
      ].join('');
    }
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/services') {
    bodyInner = [
      `<h1>Consulting Services in India — ${escapeHtml(DEFAULT_SITE_CONFIG.brandName)}</h1>`,
      '<p>Explore 270+ structured consulting services across four specialized practice verticals delivered pan-India by Tiyaso Pvt Ltd.</p>',
      ORDERED_VERTICAL_SLUGS.map((slug) => {
        const v = VERTICALS[slug];
        const count = INITIAL_SERVICES.filter((s) => s.vertical === slug && s.active).length;
        return `<section><h2><a href="/services/${v.slug}">${escapeHtml(v.title)} (${count} Services)</a></h2><p>${escapeHtml(v.description)}</p></section>`;
      }).join(''),
      '<section><h2><a href="/services/digital-india">05. Digital India — With Complete Setup</a></h2><p>Turnkey setup for Digital Classrooms, Video Conference Rooms, Online Teaching &amp; Creator Studios, Digital Advertising Boards, 3D Advertisement Panels for buildings, and Bulk Computer Setup for schools, colleges, offices &amp; training centers.</p></section>',
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/packages') {
    const activeCatIds = new Set(
      INITIAL_PACKAGE_CATEGORIES.filter((c) => c.isActive).map((c) => c.id)
    );
    const pkgs = INITIAL_PACKAGES.filter(
      (p) => p.isPublished && p.isActive && activeCatIds.has(p.categoryId)
    ).sort((a, b) => a.displayOrder - b.displayOrder);
    bodyInner = [
      `<h1>NGO, Business &amp; Election Consulting Packages — ${escapeHtml(siteConfig.brandName)}</h1>`,
      `<p>Operated by Tiyaso Private Limited (Tiyaso Pvt Ltd, CIN: ${escapeHtml(TIYASO_CIN)}). ${escapeHtml(siteConfig.packagesDeliveryNote || '99% Online Advisory Delivery across India.')}</p>`,
      pkgs
        .map((p) => {
          const items = p.features
            .map((f) => `<li>${escapeHtml(f.text)}</li>`)
            .join('');
          return `<section><h2>${escapeHtml(p.name)}</h2><p>${escapeHtml(p.shortDescription)}</p>${items ? `<ul>${items}</ul>` : ''}</section>`;
        })
        .join(''),
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/shop') {
    const liveDigital = INITIAL_DIGITAL_PRODUCTS.filter(
      (p) => p.isPublished && p.isActive
    ).sort((a, b) => a.displayOrder - b.displayOrder);
    bodyInner = [
      `<h1>Digital Shop — PDFs, Editable Documents &amp; Software — ${escapeHtml(siteConfig.brandName)}</h1>`,
      `<p>Ready-to-use compliance kits, Play School SOPs, MCA/GST legal templates, financial models, and School/NGO ERP software engineered by Tiyaso Private Limited.</p>`,
      liveDigital
        .map(
          (prod) =>
            `<section><h2>${escapeHtml(prod.title)} — INR ${prod.price.toLocaleString('en-IN')}</h2><p>${escapeHtml(prod.shortDescription)} (${escapeHtml(prod.fileFormat)} · ${escapeHtml(prod.fileSize)})</p></section>`
        )
        .join(''),
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/blog') {
    bodyInner = [
      `<h1>Advisory Insights, Compliance Playbooks &amp; Blog — ${escapeHtml(siteConfig.brandName)}</h1>`,
      '<ul>',
      publishedPosts
        .map(
          (post) =>
            `<li><a href="/blog/${escapeHtml(post.slug)}"><strong>${escapeHtml(post.title)}</strong></a> — ${escapeHtml(post.excerpt)}</li>`
        )
        .join(''),
      '</ul>',
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/about') {
    bodyInner = [
      `<h1>About ${escapeHtml(siteConfig.brandName)} — Tiyaso Private Limited (Tiyaso Pvt Ltd)</h1>`,
      `<p>${escapeHtml(siteConfig.footerTagline)}</p>`,
      `<p>Legal Entity: Tiyaso Private Limited (Tiyaso Pvt Ltd) · Corporate Identification Number (CIN): ${escapeHtml(TIYASO_CIN)} · Director: ${escapeHtml(TIYASO_DIRECTOR_NAME)}.</p>`,
      `<p>Headquartered at ${escapeHtml(siteConfig.officeAddress)} (${escapeHtml(geo.city)}, ${escapeHtml(geo.region)}), Tiyaso Private Limited delivers structured, compliance-first online and on-ground advisory across NGO Growth &amp; CSR Funding (12A, 80G, NGO Darpan, E-Anudan, CSR-1, FCRA), Business Growth &amp; GST/ITR/MCA/MSME Compliance, Play School Setup, and Election Campaign Management across India.</p>`,
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/contact') {
    bodyInner = [
      `<h1>Contact ${escapeHtml(siteConfig.brandName)}</h1>`,
      `<p>Book an online or in-office advisory consultation with Tiyaso Private Limited (Tiyaso Pvt Ltd).</p>`,
      `<p>Advisory Office: ${escapeHtml(siteConfig.officeAddress)}</p>`,
      ...(siteConfig.regionalOffices
        ? [`<p>Regional Offices: ${escapeHtml(siteConfig.regionalOffices)}</p>`]
        : []),
      `<p>Email: ${escapeHtml(siteConfig.contactEmail)} · Phone: ${escapeHtml(siteConfig.contactPhone)}${whatsappSuffix}</p>`,
      ...(siteConfig.workingHours
        ? [`<p>Working Hours: ${escapeHtml(siteConfig.workingHours)}</p>`]
        : []),
    ].join('');
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/privacy-policy') {
    bodyInner = `<h1>Privacy Policy — ${escapeHtml(siteConfig.brandName)}</h1><p>Privacy and data protection policy governing enquiries, appointments, and consultation records on ${escapeHtml(origin)} operated by Tiyaso Private Limited (Tiyaso Pvt Ltd).</p>`;
  } else if (parsed.kind === 'static' && parsed.staticRoute === '/terms-and-conditions') {
    bodyInner = `<h1>Terms &amp; Conditions — ${escapeHtml(siteConfig.brandName)}</h1><p>Terms of use and advisory engagement policies governing ${escapeHtml(origin)} operated by Tiyaso Private Limited (Tiyaso Pvt Ltd).</p>`;
  } else {
    // Homepage '/'
    const activeCatIds = new Set(
      INITIAL_PACKAGE_CATEGORIES.filter((c) => c.isActive).map((c) => c.id)
    );
    const homePackages = INITIAL_PACKAGES.filter(
      (p) => p.isPublished && p.isActive && activeCatIds.has(p.categoryId)
    ).sort((a, b) => a.displayOrder - b.displayOrder);

    bodyInner = [
      `<h1>${escapeHtml(siteConfig.brandName)} — NGO, Business, Play School &amp; Election Consulting in India</h1>`,
      `<p>Operated by <strong>Tiyaso Private Limited (Tiyaso Pvt Ltd)</strong> (CIN: ${escapeHtml(TIYASO_CIN)}, Director: ${escapeHtml(TIYASO_DIRECTOR_NAME)}), TiyaSo Advisory Consultation operates from ${escapeHtml(siteConfig.officeAddress)} and delivers 270+ structured consulting services across India (99% online delivery across all Indian states).</p>`,
      '<section><h2>5 Core Consulting &amp; Turnkey Setup Services in India</h2><ul>',
      ORDERED_VERTICAL_SLUGS.map((slug) => {
        const v = VERTICALS[slug];
        const count = INITIAL_SERVICES.filter((s) => s.vertical === slug && s.active).length;
        return `<li><a href="/services/${v.slug}"><strong>${escapeHtml(v.title)} (${count} Services)</strong></a> — ${escapeHtml(v.description)}</li>`;
      }).join(''),
      '<li><a href="/services/digital-india"><strong>05. Digital India — Complete Turnkey Setup (6 Setups)</strong></a> — Digital Classroom, Video Conference Room, Online Teaching Studio, Digital Ad Boards, 3D Building Panels &amp; Bulk Computer Lab Setup.</li>',
      '</ul></section>',
      '<section><h2>Popular NGO, Business &amp; Election Packages</h2><ul>',
      homePackages
        .map(
          (pkg) =>
            `<li><a href="/packages"><strong>${escapeHtml(pkg.name)}</strong></a> — ${escapeHtml(pkg.shortDescription)}</li>`
        )
        .join(''),
      '</ul></section>',
      '<section><h2>Frequently Asked Questions</h2><dl>',
      dynamicFaqs
        .map((faq) => `<dt>${escapeHtml(faq.question)}</dt><dd>${escapeHtml(faq.answer)}</dd>`)
        .join(''),
      '</dl></section>',
      '<section><h2>Latest Advisory Playbooks &amp; Guides</h2><ul>',
      publishedPosts
        .map(
          (post) =>
            `<li><a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a> — ${escapeHtml(post.excerpt)}</li>`
        )
        .join(''),
      '</ul></section>',
    ].join('');
  }

  return `<main data-ssr-fallback="tiyaso-seo" style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.6;">${navHtml}${bodyInner}${footerHtml}</main>`;
}

function replaceOrInsertHeadTag(
  html: string,
  pattern: RegExp,
  replacementTag: string
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, () => replacementTag);
  }
  return html.replace('</head>', `    ${replacementTag}\n  </head>`);
}

/**
 * Transforms an HTML template (dev or built `dist/index.html`) per requested route so
 * Googlebot, Bingbot, social scrapers, and zero-JS AI search crawlers immediately receive:
 *  - Accurate route-specific `<title>`, `<meta name="description">`, `<meta name="keywords">`
 *  - Exact `<link rel="canonical">` and `hreflang` alternates
 *  - Absolute `og:*` and `twitter:*` social share cards
 *  - Route-specific Schema.org JSON-LD `@graph`
 *  - Proper HTTP status (`200` for valid routes, true `404` for unknown routes) & `X-Robots-Tag`
 *  - Crawlable semantic HTML inside `<div id="root">`
 */
export function renderSeoHtmlDocument(
  templateHtml: string,
  rawPathname: string,
  options?: {
    siteUrl?: string;
    gbpProfileUrl?: string;
    siteConfig?: SiteConfig;
  }
): ServerRenderedSeoResult {
  const normalized = normalizePathname(rawPathname);
  const baseUrl = resolveServerCanonicalUrl(options?.siteUrl);
  const activeSiteConfig = options?.siteConfig ?? DEFAULT_SITE_CONFIG;
  const geo = extractGeoMetaFromAddress(activeSiteConfig.officeAddress);
  const publishedSlugs = INITIAL_BLOG_POSTS.filter((p) => p.published).map((p) => p.slug);
  const parsed = parseAppRoute(normalized, publishedSlugs);

  const meta = buildPageSeoMeta(normalized, {
    siteConfig: activeSiteConfig,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    baseUrl,
  });

  const graph = buildStructuredDataGraph(normalized, {
    siteConfig: activeSiteConfig,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    packages: INITIAL_PACKAGES,
    packageCategories: INITIAL_PACKAGE_CATEGORIES,
    digitalProducts: INITIAL_DIGITAL_PRODUCTS,
    baseUrl,
    gbpProfileUrl: options?.gbpProfileUrl,
  });

  const statusCode = parsed.kind === 'not-found' ? 404 : 200;
  let html = templateHtml;

  // 1. Core Title & Meta Description / Keywords / Robots / Geo
  html = replaceOrInsertHeadTag(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.title)}</title>`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );
  if (meta.keywords) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+name="keywords"[\s\S]*?\/?>/i,
      `<meta name="keywords" content="${escapeHtml(meta.keywords)}" />`
    );
  }
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="robots"[\s\S]*?\/?>/i,
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="geo\.region"[\s\S]*?\/?>/i,
    `<meta name="geo.region" content="${escapeHtml(geo.geoRegion)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="geo\.placename"[\s\S]*?\/?>/i,
    `<meta name="geo.placename" content="${escapeHtml(geo.geoPlacename)}" />`
  );

  // 2. Canonical URL & hreflang alternates + LLMs discovery link
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/?>/i,
    `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="alternate"\s+hreflang="en-IN"[\s\S]*?\/?>/i,
    `<link rel="alternate" hreflang="en-IN" href="${escapeHtml(meta.canonicalUrl)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="alternate"\s+hreflang="x-default"[\s\S]*?\/?>/i,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(meta.canonicalUrl)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="alternate"\s+type="text\/markdown"[\s\S]*?\/?>/i,
    `<link rel="alternate" type="text/markdown" title="TiyaSo Advisory LLMs Index" href="${escapeHtml(`${baseUrl}/llms.txt`)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<link\s+rel="alternate"\s+type="application\/rss\+xml"[\s\S]*?\/?>/i,
    `<link rel="alternate" type="application/rss+xml" title="TiyaSo Advisory Consultation — Compliance Playbooks &amp; News RSS" href="${escapeHtml(`${baseUrl}/rss.xml`)}" />`
  );

  // 3. Open Graph Tags (always absolute image & canonical URLs)
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:type"[\s\S]*?\/?>/i,
    `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/?>/i,
    `<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:image"[\s\S]*?\/?>/i,
    `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+property="og:image:alt"[\s\S]*?\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtml(meta.title)}" />`
  );

  if (meta.publishedTime) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="article:published_time"[\s\S]*?\/?>/i,
      `<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />`
    );
  }
  if (meta.modifiedTime) {
    html = replaceOrInsertHeadTag(
      html,
      /<meta\s+property="article:modified_time"[\s\S]*?\/?>/i,
      `<meta property="article:modified_time" content="${escapeHtml(meta.modifiedTime)}" />`
    );
  }

  // 4. Twitter / X Card Tags
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:image"[\s\S]*?\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" />`
  );
  html = replaceOrInsertHeadTag(
    html,
    /<meta\s+name="twitter:image:alt"[\s\S]*?\/?>/i,
    `<meta name="twitter:image:alt" content="${escapeHtml(meta.title)}" />`
  );

  // 5. Route-Specific Schema.org JSON-LD @graph
  const jsonLdScript = `<script id="tiyaso-static-schema" type="application/ld+json">${serializeJsonLdSafe(graph)}</script>`;
  html = replaceOrInsertHeadTag(
    html,
    /<script\s+id="tiyaso-static-schema"[\s\S]*?<\/script>/i,
    jsonLdScript
  );

  // 6. Populate `<div id="root">` with crawlable zero-JS semantic HTML for Googlebot & AI Search
  const semanticBody = buildRouteSemanticHtml(normalized, baseUrl, activeSiteConfig);
  const wrappedRoot = `<div id="root"><!--ssr-root-start-->${semanticBody}<!--ssr-root-end--></div>`;
  if (/<div\s+id="root">\s*<!--ssr-root-start-->[\s\S]*?<!--ssr-root-end-->\s*<\/div>/i.test(html)) {
    html = html.replace(
      /<div\s+id="root">\s*<!--ssr-root-start-->[\s\S]*?<!--ssr-root-end-->\s*<\/div>/i,
      () => wrappedRoot
    );
  } else {
    html = html.replace(/<div\s+id="root"><\/div>/i, () => wrappedRoot);
  }

  return {
    html,
    statusCode,
    xRobotsTag: meta.robots,
    canonicalUrl: meta.canonicalUrl,
    title: meta.title,
  };
}
