import test from 'node:test';
import assert from 'node:assert/strict';
import { hasPermission } from './rbac';
import { generateTotpCode, generateTotpSecret, verifyTotpCode } from './mfa';
import { computeSha256Hex, decryptRecord, encryptRecord } from './crypto';
import {
  buildActivityLogsCsv,
  buildMonthlyPerformanceCsv,
  escapeCsvCell,
} from './exporters';
import {
  searchSiteContent,
  validateAppointmentInput,
  validateInquiryInput,
  validateSafeUrl,
} from './validators';
import type { ActivityLog, BlogPost, ServiceItem } from '../types/advisory';
import {
  OWNER_SUPER_ADMIN_EMAIL,
  emailToAccessDocId,
  evaluateAdminLoginAccess,
  isOwnerSuperAdminEmail,
  mergeAuthorizedTeamRoster,
} from './adminAccess';

test('RBAC permission engine enforces role boundaries', () => {
  assert.equal(hasPermission('super_admin', 'manage_rbac'), true);
  assert.equal(hasPermission('super_admin', 'manage_backups'), true);
  assert.equal(hasPermission('content_editor', 'manage_services'), true);
  assert.equal(hasPermission('content_editor', 'manage_blog'), true);
  assert.equal(hasPermission('content_editor', 'manage_rbac'), false);
  assert.equal(hasPermission('operations_manager', 'manage_appointments'), true);
  assert.equal(hasPermission('operations_manager', 'customize_brand'), false);
  assert.equal(hasPermission('compliance_auditor', 'view_audit_logs'), true);
  assert.equal(hasPermission('compliance_auditor', 'manage_services'), false);
});

test('RFC 6238 TOTP MFA generates and verifies 6-digit codes', async () => {
  const secret = generateTotpSecret(16);
  assert.equal(secret.length, 16);
  const now = 1_760_000_000_000;
  const code = await generateTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(await verifyTotpCode(secret, code, now), true);
  assert.equal(await verifyTotpCode(secret, '000000', now), code === '000000');
  assert.equal(await verifyTotpCode(secret, 'abc123', now), false);
});

test('AES-256-GCM encryption round-trips sensitive records and computes SHA-256', async () => {
  const payload = JSON.stringify({
    client: 'Aarav Sharma',
    phone: '+91 98100 12345',
    vertical: 'ngo-growth',
  });
  const ciphertext = await encryptRecord(payload, 'tiyaso-test-passphrase');
  assert.ok(!ciphertext.includes('Aarav Sharma'));
  const decrypted = await decryptRecord(ciphertext, 'tiyaso-test-passphrase');
  assert.equal(decrypted, payload);

  const hash = await computeSha256Hex(ciphertext);
  assert.equal(hash.length, 64);
  assert.match(hash, /^[a-f0-9]{64}$/);
});

test('CSV exporter escapes commas, quotes, and neutralizes formula injection', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), `'+SUM(A1:A2)`);
  assert.equal(escapeCsvCell('Normal, Text'), '"Normal, Text"');

  const logs: ActivityLog[] = [
    {
      id: 'log-1',
      actorEmail: 'nts2tech@gmail.com',
      actorRole: 'super_admin',
      action: 'SERVICE_CREATED',
      resource: 'services/svc-1',
      details: 'Added CSR Proposal Preparation',
      severity: 'info',
      region: 'asia-south1',
      timestamp: '2026-11-26T09:00:00.000Z',
    },
  ];
  const csv = buildActivityLogsCsv(logs);
  assert.ok(csv.includes('SERVICE_CREATED'));
  assert.ok(csv.includes('nts2tech@gmail.com'));

  const monthlyCsv = buildMonthlyPerformanceCsv({
    monthLabel: 'Nov 2026',
    appointments: [],
    inquiries: [],
    subscribers: [],
    services: [],
  });
  assert.ok(monthlyCsv.includes('Business Growth & Development'));
  assert.ok(monthlyCsv.includes('NGO Growth & Development'));
});

test('Form validators reject invalid inputs and allow valid submissions', () => {
  const emptyErrors = validateAppointmentInput({
    clientName: '',
    clientEmail: 'not-an-email',
    clientPhone: '123',
    organization: '',
    vertical: 'business-growth',
    serviceTitle: '',
    preferredDate: '',
    preferredSlot: '',
    notes: '',
    gdprConsent: false,
  });
  assert.ok(emptyErrors.clientName);
  assert.ok(emptyErrors.clientEmail);
  assert.ok(emptyErrors.clientPhone);
  assert.ok(emptyErrors.preferredDate);
  assert.ok(emptyErrors.gdprConsent);

  const validErrors = validateAppointmentInput({
    clientName: 'Priya Deshmukh',
    clientEmail: 'priya@deshmukhventures.in',
    clientPhone: '+91 98201 44510',
    organization: 'Deshmukh Ventures',
    vertical: 'play-school',
    serviceTitle: 'Montessori Material Setup',
    preferredDate: '2026-12-05',
    preferredSlot: '11:00 AM IST',
    notes: 'Planning a 4,000 sq ft campus in Pune.',
    gdprConsent: true,
  });
  assert.deepEqual(validErrors, {});

  const badInq = validateInquiryInput({
    name: 'A',
    email: 'bad',
    phone: '',
    vertical: 'ngo-growth',
    subject: 'Hi',
    message: 'Short',
  });
  assert.ok(badInq.name);
  assert.ok(badInq.email);
  assert.ok(badInq.subject);
  assert.ok(badInq.message);

  assert.equal(validateSafeUrl('https://tiyaso.com'), true);
  assert.equal(validateSafeUrl('javascript:alert(1)'), false);
});

test('Cross-site search returns matching services, pages, and blog posts', () => {
  const services: ServiceItem[] = [
    {
      id: 'ngo-15',
      vertical: 'ngo-growth',
      subCategory: 'B. CSR Funding & Corporate Grants',
      number: 15,
      title: 'CSR Funding Consultancy',
      summary: 'End-to-end corporate social responsibility funding advisory.',
      active: true,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
  ];
  const posts: BlogPost[] = [
    {
      id: 'post-1',
      title: 'Navigating CSR-1 and 12A/80G Compliance',
      slug: 'navigating-csr-1-compliance',
      category: 'NGO Growth',
      author: 'TiyaSo Advisory Desk',
      excerpt: 'Key regulatory steps for Indian nonprofits.',
      content: 'Full article text...',
      coverImage: '/src/assets/images/hero_ngo_impact_1795683097418.jpg',
      readTimeMinutes: 5,
      published: true,
      publishedAt: '2026-11-10T00:00:00.000Z',
      updatedAt: '2026-11-10T00:00:00.000Z',
    },
  ];

  const results = searchSiteContent('CSR', services, posts);
  assert.ok(results.some((r) => r.type === 'service' && r.id === 'ngo-15'));
  assert.ok(results.some((r) => r.type === 'blog' && r.id === 'post-1'));
});

test('FAQPage JSON-LD schema builder, safe serializer, filtering, and validation work accurately', async () => {
  const {
    buildFaqPageJsonLd,
    filterFaqs,
    serializeJsonLdSafe,
    validateFaqInput,
  } = await import('./seo');
  const { INITIAL_FAQS } = await import('../data/faqs');

  // Verify every vertical ships with active FAQs
  for (const slug of [
    'business-growth',
    'play-school',
    'election-campaign',
    'ngo-growth',
  ] as const) {
    const verticalFaqs = filterFaqs(INITIAL_FAQS, slug, 'all', '');
    assert.ok(verticalFaqs.length >= 5, `Expected at least 5 FAQs for ${slug}`);
  }

  // Filtering by topic and search keyword
  const franchiseMatches = filterFaqs(
    INITIAL_FAQS,
    'business-growth',
    'all',
    'franchise'
  );
  assert.ok(franchiseMatches.length >= 1);
  assert.ok(
    franchiseMatches.every((f) =>
      `${f.question} ${f.answer} ${f.topic}`.toLowerCase().includes('franchise')
    )
  );

  // Build Schema.org FAQPage JSON-LD
  const ngoFaqs = filterFaqs(INITIAL_FAQS, 'ngo-growth', 'all', '');
  const schema = buildFaqPageJsonLd(ngoFaqs, {
    pageTitle: 'NGO Growth & Development — FAQs',
    pageUrl: 'https://tiyaso.com/services/ngo-growth',
    description: 'Common client questions on NGO registration and CSR funding.',
    providerName: 'TiyaSo Advisory Consultation',
  });
  assert.equal(schema['@context'], 'https://schema.org');
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, ngoFaqs.length);
  assert.equal(schema.mainEntity[0]['@type'], 'Question');
  assert.equal(schema.mainEntity[0].acceptedAnswer['@type'], 'Answer');
  assert.equal(schema.mainEntity[0].name, ngoFaqs[0].question);

  // Safe JSON-LD serialization escapes closing script tags
  const dangerous = serializeJsonLdSafe({
    text: '</script><script>alert(1)</script>',
  });
  assert.ok(!dangerous.includes('</script>'));
  assert.ok(dangerous.includes('\\u003c/script>'));

  // FAQ validation matches blueprint bounds
  const badFaq = validateFaqInput({ topic: 'A', question: 'Short?', answer: 'Too short' });
  assert.ok(badFaq.topic);
  assert.ok(badFaq.question);
  assert.ok(badFaq.answer);

  const validFaq = validateFaqInput({
    topic: 'CSR Compliance',
    question: 'What is the validity period of 12A and 80G registration?',
    answer:
      'Provisional 12A and 80G approvals are granted for 3 years, while regular renewals are valid for 5 years subject to timely filing.',
  });
  assert.deepEqual(validFaq, {});
});

test('Testimonial carousel math, swipe thresholds, vertical filtering, interleaving, windowing, and catalog coverage work accurately', async () => {
  const {
    computeAutoPlayProgress,
    filterTestimonialsByVertical,
    formatSlideCounter,
    getInitials,
    getSwipeDirection,
    getVisibleSlideWindow,
    interleaveTestimonialsByVertical,
    wrapIndex,
  } = await import('./carousel');
  const { TESTIMONIALS } = await import('../data/catalog');

  // Index wrapping
  assert.equal(wrapIndex(0, 3), 0);
  assert.equal(wrapIndex(3, 3), 0);
  assert.equal(wrapIndex(-1, 3), 2);
  assert.equal(wrapIndex(-4, 3), 2);
  assert.equal(wrapIndex(5, 0), 0);

  // Swipe gesture direction (distance + velocity momentum)
  assert.equal(getSwipeDirection(-60, -100), 1); // drag left -> next
  assert.equal(getSwipeDirection(60, 100), -1); // drag right -> previous
  assert.equal(getSwipeDirection(-20, -600), 1); // brisk flick left -> next
  assert.equal(getSwipeDirection(20, 600), -1); // brisk flick right -> previous
  assert.equal(getSwipeDirection(-15, -50), 0); // small movement -> snap back
  assert.equal(getSwipeDirection(0, 0), 0);

  // Counter formatting & initials
  assert.equal(formatSlideCounter(0, 3), '01 / 03');
  assert.equal(formatSlideCounter(2, 12), '03 / 12');
  assert.equal(formatSlideCounter(-1, 3), '03 / 03');
  assert.equal(formatSlideCounter(0, 0), '00 / 00');
  assert.equal(getInitials('Dr. Meenakshi Nair'), 'MN');
  assert.equal(getInitials('Devendra Pratap Singh'), 'DS');
  assert.equal(getInitials('Neha & Rohit Agarwal'), 'NA');

  // Auto-play progress clamping
  assert.equal(computeAutoPlayProgress(0, 6000), 0);
  assert.equal(computeAutoPlayProgress(3000, 6000), 0.5);
  assert.equal(computeAutoPlayProgress(9000, 6000), 1);
  assert.equal(computeAutoPlayProgress(-100, 6000), 0);
  assert.equal(computeAutoPlayProgress(1000, 0), 0);

  // Verify every vertical has 3 attributable testimonials with quantitative proof
  for (const slug of [
    'business-growth',
    'play-school',
    'election-campaign',
    'ngo-growth',
  ] as const) {
    const list = filterTestimonialsByVertical(TESTIMONIALS, slug);
    assert.equal(list.length, 3, `Expected 3 testimonials for ${slug}`);
    assert.ok(
      list.every((t) => t.metricValue && t.metricLabel && t.quote.length > 60),
      `Expected metric proof and full quote for all ${slug} testimonials`
    );
  }
  assert.equal(filterTestimonialsByVertical(TESTIMONIALS, 'all').length, 12);

  // 4-vertical round-robin interleaving showcases all 4 verticals in the first 4 slides
  const interleaved = interleaveTestimonialsByVertical(TESTIMONIALS);
  assert.equal(interleaved.length, 12);
  assert.deepEqual(
    interleaved.slice(0, 4).map((t) => t.vertical),
    ['business-growth', 'play-school', 'election-campaign', 'ngo-growth']
  );
  assert.deepEqual(
    interleaved.slice(4, 8).map((t) => t.vertical),
    ['business-growth', 'play-school', 'election-campaign', 'ngo-growth']
  );

  // Synchronized 4-card slide windowing covers all 4 verticals per page
  const pageOne = getVisibleSlideWindow(interleaved, 1, 4);
  assert.equal(pageOne.length, 4);
  assert.deepEqual(
    pageOne.map((entry) => entry.index),
    [0, 1, 2, 3]
  );
  const pageTwo = getVisibleSlideWindow(interleaved, 5, 4);
  assert.deepEqual(
    pageTwo.map((entry) => entry.index),
    [4, 5, 6, 7]
  );
  assert.equal(getVisibleSlideWindow(TESTIMONIALS.slice(0, 3), 1, 4).length, 3);
  assert.deepEqual(getVisibleSlideWindow([], 0, 4), []);
});

test('SEO routing, unique metadata, robots policy, JSON-LD @graph, sitemap, and WhatsApp URLs work accurately', async () => {
  const {
    buildPageSeoMeta,
    buildSitemapXml,
    buildStructuredDataGraph,
    buildWhatsAppUrl,
    normalizePathname,
    parseAppRoute,
    resolveCanonicalBaseUrl,
  } = await import('./seo');
  const {
    DEFAULT_SITE_CONFIG,
    INITIAL_BLOG_POSTS,
    INITIAL_SERVICES,
  } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  const baseUrl = resolveCanonicalBaseUrl('https://tiyaso.com/');
  assert.equal(baseUrl, 'https://tiyaso.com');

  // Path normalization & route parsing (no Soft 404s)
  assert.equal(normalizePathname('/services/ngo-growth/'), '/services/ngo-growth');
  assert.equal(normalizePathname('/'), '/');

  const slugs = INITIAL_BLOG_POSTS.filter((p) => p.published).map((p) => p.slug);
  assert.equal(parseAppRoute('/services/play-school', slugs).kind, 'static');
  assert.equal(
    parseAppRoute(`/blog/${slugs[0]}`, slugs).kind,
    'blog-post'
  );
  assert.equal(
    parseAppRoute('/blog/non-existent-article-xyz', slugs).kind,
    'not-found'
  );
  assert.equal(parseAppRoute('/random-unknown-route', slugs).kind, 'not-found');

  // All 16 canonical public routes must have unique titles, unique descriptions, and indexable robots
  const publicRoutes = [
    '/',
    '/about',
    '/services',
    '/packages',
    '/services/business-growth',
    '/services/play-school',
    '/services/election-campaign',
    '/services/ngo-growth',
    '/blog',
    ...slugs.map((s) => `/blog/${s}`),
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
  ];
  assert.equal(publicRoutes.length, 18);

  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const seoCtx = {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    baseUrl,
  };

  for (const routePath of publicRoutes) {
    const meta = buildPageSeoMeta(routePath, seoCtx);
    assert.ok(meta.title.length >= 25, `Title too short for ${routePath}`);
    assert.ok(meta.description.length >= 70, `Description too short for ${routePath}`);
    assert.ok(
      meta.robots.includes('index') && !meta.robots.includes('noindex'),
      `Public route ${routePath} must be indexable`
    );
    assert.equal(meta.ogLocale, 'en_IN');
    assert.equal(meta.canonicalUrl, `${baseUrl}${routePath === '/' ? '/' : routePath}`);
    assert.ok(!titles.has(meta.title), `Duplicate title detected on ${routePath}: ${meta.title}`);
    assert.ok(
      !descriptions.has(meta.description),
      `Duplicate description detected on ${routePath}`
    );
    titles.add(meta.title);
    descriptions.add(meta.description);
  }

  // Private /admin route & 404 route must carry strict noindex directives
  const adminMeta = buildPageSeoMeta('/admin', seoCtx);
  assert.equal(adminMeta.robots, 'noindex, nofollow');
  const notFoundMeta = buildPageSeoMeta('/does-not-exist-page', seoCtx);
  assert.equal(notFoundMeta.robots, 'noindex, follow');

  // Unified Schema.org @graph verification across key routes (zero fake ratings)
  const graphCtx = {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    baseUrl,
  };

  const homeGraph = buildStructuredDataGraph('/', graphCtx) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };
  assert.equal(homeGraph['@context'], 'https://schema.org');
  assert.ok(homeGraph['@graph'].some((n) => n['@id'] === `${baseUrl}/#organization`));
  assert.ok(homeGraph['@graph'].some((n) => n['@type'] === 'WebSite'));
  assert.ok(!JSON.stringify(homeGraph).includes('AggregateRating'));

  const verticalGraph = buildStructuredDataGraph('/services/ngo-growth', graphCtx) as {
    '@graph': Array<Record<string, unknown>>;
  };
  assert.ok(verticalGraph['@graph'].some((n) => n['@type'] === 'Service'));
  assert.ok(verticalGraph['@graph'].some((n) => n['@type'] === 'FAQPage'));
  assert.ok(verticalGraph['@graph'].some((n) => n['@type'] === 'BreadcrumbList'));
  assert.ok(!JSON.stringify(verticalGraph).includes('AggregateRating'));

  const articleGraph = buildStructuredDataGraph(`/blog/${slugs[0]}`, graphCtx) as {
    '@graph': Array<Record<string, unknown>>;
  };
  assert.ok(articleGraph['@graph'].some((n) => n['@type'] === 'BlogPosting'));
  assert.ok(articleGraph['@graph'].some((n) => n['@type'] === 'BreadcrumbList'));

  // XML sitemap includes all 13 public routes and excludes /admin and draft posts
  const sitemapWithDraft = buildSitemapXml(baseUrl, [
    ...INITIAL_BLOG_POSTS,
    {
      ...INITIAL_BLOG_POSTS[0],
      id: 'draft-1',
      slug: 'internal-draft-post',
      published: false,
    },
  ]);
  for (const routePath of publicRoutes) {
    assert.ok(
      sitemapWithDraft.includes(`<loc>${baseUrl}${routePath}</loc>`),
      `Sitemap missing ${routePath}`
    );
  }
  assert.ok(!sitemapWithDraft.includes('/admin'));
  assert.ok(!sitemapWithDraft.includes('internal-draft-post'));

  // WhatsApp click-to-chat URL builder
  const wa = buildWhatsAppUrl('+91 98110 42900', 'Hello TiyaSo Advisory');
  assert.equal(wa, 'https://wa.me/919811042900?text=Hello%20TiyaSo%20Advisory');
  assert.equal(buildWhatsAppUrl('123', 'Hi'), null);
});

test('robots.config.ts generates RFC 9309 robots.txt allowing public pages and excluding admin & internal test paths', async () => {
  const { generateRobotsTxt, ROBOTS_CONFIG } = await import('../../robots.config');

  const defaultOutput = generateRobotsTxt(ROBOTS_CONFIG);
  assert.ok(defaultOutput.includes('User-agent: *\nAllow: /'));
  assert.ok(defaultOutput.includes('Disallow: /admin\n'));
  assert.ok(defaultOutput.includes('Disallow: /admin/\n'));
  assert.ok(defaultOutput.includes('Disallow: /test\n'));
  assert.ok(defaultOutput.includes('Disallow: /test/\n'));
  assert.ok(defaultOutput.includes('Disallow: /tests/\n'));
  assert.ok(defaultOutput.includes('Disallow: /__test__/\n'));
  assert.ok(defaultOutput.includes('Disallow: /__tests__/\n'));
  assert.ok(defaultOutput.includes('Disallow: /internal/\n'));
  assert.ok(defaultOutput.includes('Disallow: /debug/\n'));
  assert.ok(defaultOutput.includes('Disallow: /staging/\n'));
  assert.ok(defaultOutput.includes('Disallow: /preview/\n'));
  assert.ok(defaultOutput.includes('Disallow: /api/internal/\n'));
  assert.ok(defaultOutput.includes('User-agent: OAI-SearchBot'));
  assert.ok(defaultOutput.includes('User-agent: PerplexityBot'));
  assert.ok(defaultOutput.includes('Sitemap: https://tiyaso.com/sitemap.xml'));

  // Never accidentally disallow any public route
  for (const pub of ['/about', '/services', '/blog', '/contact']) {
    assert.ok(!defaultOutput.includes(`Disallow: ${pub}`), `Must not disallow ${pub}`);
  }

  // Respects custom production siteUrl and trims trailing slashes
  const customOutput = generateRobotsTxt(ROBOTS_CONFIG, {
    siteUrl: 'https://advisory.tiyaso.com///',
  });
  assert.ok(customOutput.includes('Sitemap: https://advisory.tiyaso.com/sitemap.xml'));
});

test('ResponsiveImage resolver builds mobile/tablet/desktop WebP & JPEG srcset and sizes accurately', async () => {
  const {
    PRESET_SIZES,
    RESPONSIVE_IMAGE_MANIFEST,
    buildSrcSetString,
    resolveImageSizes,
    resolveResponsiveImageSources,
  } = await import('./responsiveImages');
  const { VERTICAL_LIST, IMG_HQ } = await import('../data/catalog');

  // Verify all 4 service vertical heroes + About HQ image are registered in manifest
  for (const vertical of VERTICAL_LIST) {
    const resolved = resolveResponsiveImageSources(vertical.heroImage);
    assert.equal(resolved.hasResponsiveVariants, true, `Missing variants for ${vertical.slug}`);
    assert.ok(resolved.webpSrcSet?.includes('480w'), 'Expected 480w mobile WebP variant');
    assert.ok(resolved.webpSrcSet?.includes('880w'), 'Expected 880w tablet WebP variant');
    assert.ok(resolved.webpSrcSet?.includes('1376w'), 'Expected 1376w desktop WebP variant');
    assert.ok(resolved.fallbackSrcSet?.includes('480w'), 'Expected 480w mobile JPEG fallback');
    assert.ok(resolved.fallbackSrcSet?.includes('1376w'), 'Expected 1376w desktop JPEG fallback');
    assert.equal(resolved.intrinsicWidth, 1376);
    assert.equal(resolved.intrinsicHeight, 768);
  }

  const hqResolved = resolveResponsiveImageSources(IMG_HQ);
  assert.equal(hqResolved.hasResponsiveVariants, true);
  assert.ok(hqResolved.webpSrcSet?.includes('480w'));
  assert.ok(hqResolved.webpSrcSet?.includes('880w'));
  assert.ok(hqResolved.webpSrcSet?.includes('1200w'));
  assert.equal(Object.keys(RESPONSIVE_IMAGE_MANIFEST).length, 5);

  // Width sorting in buildSrcSetString
  const sorted = buildSrcSetString([
    { url: '/img-lg.webp', width: 1200 },
    { url: '/img-sm.webp', width: 480 },
    { url: '/img-md.webp', width: 880 },
  ]);
  assert.equal(sorted, '/img-sm.webp 480w, /img-md.webp 880w, /img-lg.webp 1200w');

  // Preset and explicit sizes resolution
  assert.equal(resolveImageSizes(undefined, 'hero'), PRESET_SIZES.hero);
  assert.equal(resolveImageSizes(undefined, 'card-half'), PRESET_SIZES['card-half']);
  assert.equal(resolveImageSizes('(max-width: 600px) 100vw, 50vw', 'hero'), '(max-width: 600px) 100vw, 50vw');

  // External / admin-uploaded URLs degrade cleanly without fabricating broken paths
  const external = resolveResponsiveImageSources('https://cdn.example.com/custom-banner.jpg');
  assert.equal(external.hasResponsiveVariants, false);
  assert.equal(external.fallbackSrc, 'https://cdn.example.com/custom-banner.jpg');
  assert.equal(external.webpSrcSet, undefined);
});

test('Lazy chunk loader retries transient failures and deduplicates idempotent preloads', async () => {
  const { createLazyComponent, importWithRetry } = await import('./lazyChunks');

  // Succeeds after 2 transient failures
  let attempts = 0;
  const result = await importWithRetry(
    async () => {
      attempts += 1;
      if (attempts < 3) {
        throw new Error('Simulated chunk network timeout');
      }
      return { ok: true };
    },
    { retries: 2, retryDelayMs: 5 }
  );
  assert.equal(attempts, 3);
  assert.deepEqual(result, { ok: true });

  // Throws when retries are exhausted
  await assert.rejects(
    () =>
      importWithRetry(
        async () => {
          throw new Error('Permanent chunk error');
        },
        { retries: 1, retryDelayMs: 5 }
      ),
    /Permanent chunk error/
  );

  // createLazyComponent deduplicates concurrent/repeated preload() calls
  let loadCount = 0;
  const Dummy = () => null;
  const lazyMod = createLazyComponent(async () => {
    loadCount += 1;
    return { default: Dummy };
  });
  const [a, b] = await Promise.all([lazyMod.preload(), lazyMod.preload()]);
  assert.equal(loadCount, 1);
  assert.equal(a.default, Dummy);
  assert.equal(b.default, Dummy);
});

test('Packages catalog ships NGO (4), Business (3), Election Contact-for-Details (1), and Play School (3) packages with full pure helpers & SEO schema', async () => {
  const {
    INITIAL_PACKAGES,
    INITIAL_PACKAGE_CATEGORIES,
    LEGACY_SAMPLE_PACKAGE_IDS,
    LEGACY_SAMPLE_SEED_TS,
  } = await import('../data/packages');
  const {
    duplicatePackageDraft,
    formatPackagePrice,
    getCategoryPackageCountWarnings,
    getPublicCategories,
    getPublicPackagesByCategory,
    isLegacySampleCategoryCatalog,
    isLegacySamplePackageCatalog,
    mergeMissingPlaySchoolCatalog,
    reorderList,
    validateCategoryInput,
    validatePackageEnquiryInput,
    validatePackageInput,
  } = await import('./packages');
  const { buildPageSeoMeta, buildStructuredDataGraph } = await import('./seo');
  const { DEFAULT_SITE_CONFIG, INITIAL_BLOG_POSTS, INITIAL_SERVICES } =
    await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  // 5 active categories (NGO Service, Business, Election, Play School Setup, Digital India), 14 packages total
  const activeCats = getPublicCategories(INITIAL_PACKAGE_CATEGORIES);
  assert.equal(activeCats.length, 5);
  assert.deepEqual(
    activeCats.map((c) => c.id),
    ['ngo-growth', 'business-growth', 'election-campaign', 'play-school', 'digital-india']
  );
  assert.equal(INITIAL_PACKAGES.length, 14);
  assert.equal(getPublicPackagesByCategory(INITIAL_PACKAGES, 'ngo-growth').length, 4);
  assert.equal(getPublicPackagesByCategory(INITIAL_PACKAGES, 'business-growth').length, 3);
  assert.equal(getPublicPackagesByCategory(INITIAL_PACKAGES, 'election-campaign').length, 1);
  assert.equal(getPublicPackagesByCategory(INITIAL_PACKAGES, 'play-school').length, 3);
  assert.equal(getPublicPackagesByCategory(INITIAL_PACKAGES, 'digital-india').length, 3);

  // Verify exact requested package names & deliverable counts
  const expectedCounts: Record<string, number> = {
    'New NGO Starter Package': 6,
    'New NGO Starter Pro Package': 17,
    'NGO Booster Package': 6,
    'NGO Booster Pro Package': 9,
    'Business Starter Package': 7,
    'Business Starter Pro Package': 19,
    'Business Starter Pro Max Package': 20,
    'Election Campaign Packages': 1,
    'Starter Package – Essential Play School Setup': 36,
    'Professional Package – Complete Play School Setup': 57,
    'Premium Package – Complete School Launch & Development': 70,
    'Starter Digital Setup Package': 7,
    'Professional Institutional Setup Package': 8,
    'Premium Campus, Lab & 3D Signage Package': 9,
  };
  for (const pkg of INITIAL_PACKAGES) {
    assert.equal(
      pkg.features.length,
      expectedCounts[pkg.name],
      `Unexpected feature count for ${pkg.name}`
    );
    assert.deepEqual(validatePackageInput(pkg), {}, `Package ${pkg.name} must pass validation`);
    assert.equal(pkg.pricingType, 'contact');
    assert.equal(pkg.price, null);
    assert.equal(pkg.isDraftSample, false);
  }
  const electionPkg = getPublicPackagesByCategory(INITIAL_PACKAGES, 'election-campaign')[0];
  assert.equal(electionPkg.ctaText, 'Contact for Details');
  assert.equal(electionPkg.ctaType, 'contact');

  // Verify Play School 3 tiers (Starter, Professional Most Popular, Premium All-in-One) + SEO metadata & migration helper
  const playSchoolPkgs = getPublicPackagesByCategory(INITIAL_PACKAGES, 'play-school');
  assert.equal(playSchoolPkgs[0].seoTitle, 'Play School Setup Starter Package | TiyaSo');
  assert.equal(playSchoolPkgs[0].additionalBenefits.length, 5);
  assert.equal(playSchoolPkgs[1].badgeText, 'Most Popular');
  assert.equal(playSchoolPkgs[1].seoTitle, 'Professional Play School Setup Package | TiyaSo');
  assert.equal(playSchoolPkgs[1].additionalBenefits.length, 11);
  assert.equal(playSchoolPkgs[2].badgeText, 'All-in-One Solution');
  assert.equal(playSchoolPkgs[2].seoTitle, 'Premium Play School Setup Solutions | TiyaSo');
  assert.equal(playSchoolPkgs[2].additionalBenefits.length, 21);
  assert.ok(playSchoolPkgs[2].termsAndConditions.includes('No Guaranteed Admissions'));
  assert.ok(playSchoolPkgs[2].termsAndConditions.length <= 3000);

  const remoteWithoutPlaySchool = INITIAL_PACKAGES.filter(
    (p) => p.categoryId !== 'play-school' && p.categoryId !== 'digital-india'
  );
  const remoteCatsDisabledPlaySchool = INITIAL_PACKAGE_CATEGORIES.filter(
    (c) => c.id !== 'digital-india'
  ).map((c) =>
    c.id === 'play-school'
      ? { ...c, isActive: false, subtitle: 'Custom Preschool Launch & Consulting on Request' }
      : c
  );
  const mergedMigration = mergeMissingPlaySchoolCatalog(
    remoteCatsDisabledPlaySchool,
    remoteWithoutPlaySchool,
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES
  );
  assert.equal(mergedMigration.needsPlaySchoolSeed, true);
  assert.equal(mergedMigration.needsDigitalIndiaSeed, true);
  assert.equal(mergedMigration.packages.length, 14);
  assert.equal(
    mergedMigration.categories.find((c) => c.id === 'play-school')?.isActive,
    true
  );
  assert.equal(
    mergedMigration.categories.find((c) => c.id === 'digital-india')?.isActive,
    true
  );
  const alreadyMigrated = mergeMissingPlaySchoolCatalog(
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES,
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES
  );
  assert.equal(alreadyMigrated.needsPlaySchoolSeed, false);
  assert.equal(alreadyMigrated.needsDigitalIndiaSeed, false);

  // Deleting ALL packages inside an existing active Play School or Digital India category must NOT resurrect defaults
  const afterDeletingAllDigitalIndia = mergeMissingPlaySchoolCatalog(
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES.filter((p) => p.categoryId !== 'digital-india'),
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES
  );
  assert.equal(afterDeletingAllDigitalIndia.needsDigitalIndiaSeed, false);
  assert.equal(
    afterDeletingAllDigitalIndia.packages.filter((p) => p.categoryId === 'digital-india')
      .length,
    0
  );

  const afterDeletingAllPlaySchool = mergeMissingPlaySchoolCatalog(
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES.filter((p) => p.categoryId !== 'play-school'),
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES
  );
  assert.equal(afterDeletingAllPlaySchool.needsPlaySchoolSeed, false);
  assert.equal(
    afterDeletingAllPlaySchool.packages.filter((p) => p.categoryId === 'play-school')
      .length,
    0
  );

  // Tombstoned IDs must not be resurrected during initial category migration either
  const deletedDigitalIndiaId = INITIAL_PACKAGES.find(
    (p) => p.categoryId === 'digital-india'
  )!.id;
  const migratedWithTombstone = mergeMissingPlaySchoolCatalog(
    remoteCatsDisabledPlaySchool,
    remoteWithoutPlaySchool,
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES,
    { deletedPackageIds: [deletedDigitalIndiaId] }
  );
  assert.equal(
    migratedWithTombstone.packages.some((p) => p.id === deletedDigitalIndiaId),
    false
  );

  // Legacy untouched template seed detection
  assert.equal(isLegacySamplePackageCatalog(INITIAL_PACKAGES), false);
  assert.equal(isLegacySampleCategoryCatalog(INITIAL_PACKAGE_CATEGORIES), false);
  const legacySampleDocs = LEGACY_SAMPLE_PACKAGE_IDS.map((id, idx) => ({
    ...INITIAL_PACKAGES[idx % INITIAL_PACKAGES.length],
    id,
    isDraftSample: true,
    updatedAt: LEGACY_SAMPLE_SEED_TS,
  }));
  assert.equal(isLegacySamplePackageCatalog(legacySampleDocs), true);
  assert.equal(
    isLegacySamplePackageCatalog([
      ...legacySampleDocs.slice(0, 1),
      { ...legacySampleDocs[1], isDraftSample: false },
    ]),
    false
  );

  // Zero category balance warnings initially; warning triggers when an active category has 0 published packages
  const initialSummaries = getCategoryPackageCountWarnings(
    INITIAL_PACKAGE_CATEGORIES,
    INITIAL_PACKAGES
  );
  assert.ok(initialSummaries.every((s) => s.isBalanced && s.warningMessage === null));

  const modified = INITIAL_PACKAGES.map((p) =>
    p.categoryId === 'election-campaign' ? { ...p, isPublished: false } : p
  );
  const warnings = getCategoryPackageCountWarnings(
    INITIAL_PACKAGE_CATEGORIES,
    modified
  ).filter((s) => s.warningMessage !== null);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].categoryId, 'election-campaign');
  assert.equal(getPublicPackagesByCategory(modified, 'election-campaign').length, 0);

  // Price formatting (contact, fixed + auto discount %, starting_from + manual label)
  assert.deepEqual(
    formatPackagePrice({
      pricingType: 'contact',
      price: null,
      previousPrice: null,
      currency: 'INR',
      discountLabel: '',
    }),
    {
      primaryLabel: 'Contact for Price',
      previousLabel: null,
      discountBadge: null,
      hasNumericPrice: false,
    }
  );
  const fixedPrice = formatPackagePrice({
    pricingType: 'fixed',
    price: 40000,
    previousPrice: 50000,
    currency: 'INR',
    discountLabel: '',
  });
  assert.equal(fixedPrice.primaryLabel, '₹40,000');
  assert.equal(fixedPrice.previousLabel, '₹50,000');
  assert.equal(fixedPrice.discountBadge, 'Save 20%');
  assert.equal(fixedPrice.hasNumericPrice, true);

  const startingPrice = formatPackagePrice({
    pricingType: 'starting_from',
    price: 25000,
    previousPrice: null,
    currency: 'INR',
    discountLabel: 'Introductory',
  });
  assert.equal(startingPrice.primaryLabel, 'Starting from ₹25,000');
  assert.equal(startingPrice.discountBadge, 'Introductory');

  // Reordering and duplication
  assert.deepEqual(reorderList(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  const dup = duplicatePackageDraft(
    INITIAL_PACKAGES[0],
    INITIAL_PACKAGES,
    'pkg-ngo-copy-1'
  );
  assert.equal(dup.isPublished, false);
  assert.equal(dup.displayOrder, 5);
  assert.notEqual(dup.slug, INITIAL_PACKAGES[0].slug);

  // Validators match blueprint bounds
  const badPkg = validatePackageInput({
    name: 'A',
    slug: 'BAD SLUG',
    subtitle: '',
    shortDescription: 'Too short',
    fullDescription: '',
    pricingType: 'fixed',
    price: null,
    previousPrice: null,
    currency: 'INR',
    discountLabel: '',
    duration: '',
    features: [],
    additionalBenefits: [],
    ctaText: '',
    ctaType: 'custom_link',
    ctaCustomUrl: 'javascript:alert(1)',
    image: '',
    displayOrder: 0,
  });
  assert.ok(badPkg.name);
  assert.ok(badPkg.slug);
  assert.ok(badPkg.shortDescription);
  assert.ok(badPkg.price);
  assert.ok(badPkg.features);
  assert.ok(badPkg.ctaText);
  assert.ok(badPkg.ctaCustomUrl);
  assert.ok(badPkg.displayOrder);

  assert.deepEqual(validatePackageInput(INITIAL_PACKAGES[0]), {});
  assert.deepEqual(validateCategoryInput(INITIAL_PACKAGE_CATEGORIES[0]), {});

  const badEnq = validatePackageEnquiryInput({
    fullName: 'A',
    phone: '12',
    email: 'invalid',
    city: '',
    message: 'short',
  });
  assert.ok(badEnq.fullName && badEnq.phone && badEnq.email && badEnq.city && badEnq.message);
  assert.deepEqual(
    validatePackageEnquiryInput({
      fullName: 'Siddharth Rao',
      phone: '+91 98110 42900',
      email: 'siddharth@example.in',
      city: 'Noida',
      message: 'Looking for Business Growth Package advisory details.',
    }),
    {}
  );

  // RBAC checks for packages & package enquiries
  assert.equal(hasPermission('super_admin', 'manage_packages'), true);
  assert.equal(hasPermission('content_editor', 'manage_packages'), true);
  assert.equal(hasPermission('operations_manager', 'manage_package_enquiries'), true);
  assert.equal(hasPermission('compliance_auditor', 'manage_packages'), false);

  // SEO metadata & structured data for /packages (no fake ratings or prices)
  const meta = buildPageSeoMeta('/packages', {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    baseUrl: 'https://tiyaso.com',
  });
  assert.equal(
    meta.title,
    'NGO, Business & Election Consulting Packages | TiyaSo'
  );
  assert.equal(meta.canonicalUrl, 'https://tiyaso.com/packages');

  // Admin-editable /packages SEO overrides propagate dynamically
  const customPkgMeta = buildPageSeoMeta('/packages', {
    siteConfig: {
      ...DEFAULT_SITE_CONFIG,
      packagesPageSeoTitle: 'Custom Advisory Packages 2026 | TiyaSo',
      packagesPageSeoDescription:
        'Custom 99% online advisory packages description configured via Admin Dashboard.',
    },
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    baseUrl: 'https://tiyaso.com',
  });
  assert.equal(customPkgMeta.title, 'Custom Advisory Packages 2026 | TiyaSo');
  assert.equal(
    customPkgMeta.description,
    'Custom 99% online advisory packages description configured via Admin Dashboard.'
  );

  const pkgGraph = buildStructuredDataGraph('/packages', {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    packages: INITIAL_PACKAGES,
    packageCategories: INITIAL_PACKAGE_CATEGORIES,
    baseUrl: 'https://tiyaso.com',
  }) as { '@graph': Array<Record<string, unknown>> };
  const serializedGraph = JSON.stringify(pkgGraph);
  assert.ok(pkgGraph['@graph'].some((n) => n['@type'] === 'CollectionPage'));
  assert.ok(pkgGraph['@graph'].some((n) => n['@type'] === 'ItemList'));
  assert.ok(!serializedGraph.includes('AggregateRating'));
  assert.ok(!serializedGraph.includes('"@type":"Offer"'));

  // Idempotent Firestore seeding helpers & schema completeness across all 12 defaults
  const { getMissingDefaultCategories, getMissingDefaultPackages } = await import(
    './packages'
  );
  assert.equal(
    getMissingDefaultCategories([], INITIAL_PACKAGE_CATEGORIES).length,
    5
  );
  assert.equal(
    getMissingDefaultCategories(
      INITIAL_PACKAGE_CATEGORIES.map((c) => c.id),
      INITIAL_PACKAGE_CATEGORIES
    ).length,
    0
  );
  assert.equal(getMissingDefaultPackages([], INITIAL_PACKAGES).length, 14);
  assert.equal(
    getMissingDefaultPackages([INITIAL_PACKAGES[0].id], INITIAL_PACKAGES).length,
    13
  );
  for (const pkg of INITIAL_PACKAGES) {
    assert.ok(pkg.id && pkg.slug && pkg.categoryId && pkg.name);
    assert.equal(typeof pkg.isRecommended, 'boolean');
    assert.equal(typeof pkg.isFeatured, 'boolean');
    assert.ok(Array.isArray(pkg.features) && pkg.features.length >= 1);
    assert.ok(Array.isArray(pkg.additionalBenefits));
    assert.ok(pkg.seoTitle.length >= 10 && pkg.seoDescription.length >= 20);
  }
});

test('Package Comparison helpers enforce max 3 selection and build deduplicated feature comparison rows', async () => {
  const { INITIAL_PACKAGES } = await import('../data/packages');
  const {
    MAX_COMPARE_PACKAGES,
    buildComparisonFeatureRows,
    toggleComparePackageSelection,
  } = await import('./packages');

  assert.equal(MAX_COMPARE_PACKAGES, 3);

  // Select up to 3 packages across verticals
  const step1 = toggleComparePackageSelection([], INITIAL_PACKAGES[0].id);
  assert.deepEqual(step1, { nextIds: [INITIAL_PACKAGES[0].id], limitReached: false });

  const step2 = toggleComparePackageSelection(step1.nextIds, INITIAL_PACKAGES[1].id);
  assert.equal(step2.nextIds.length, 2);
  assert.equal(step2.limitReached, false);

  const step3 = toggleComparePackageSelection(step2.nextIds, INITIAL_PACKAGES[4].id);
  assert.equal(step3.nextIds.length, 3);
  assert.equal(step3.limitReached, false);

  // 4th package is strictly rejected with limitReached: true
  const step4 = toggleComparePackageSelection(step3.nextIds, INITIAL_PACKAGES[6].id);
  assert.equal(step4.limitReached, true);
  assert.deepEqual(step4.nextIds, step3.nextIds);

  // Deselecting an already-selected package works cleanly
  const removed = toggleComparePackageSelection(step3.nextIds, INITIAL_PACKAGES[1].id);
  assert.equal(removed.limitReached, false);
  assert.deepEqual(removed.nextIds, [INITIAL_PACKAGES[0].id, INITIAL_PACKAGES[4].id]);

  // Feature matrix deduplicates shared features (case-insensitive) and supports differencesOnly
  const sharedFeaturePkgA = {
    ...INITIAL_PACKAGES[0],
    id: 'cmp-a',
    features: [
      { id: 'f1', text: 'Discovery Call', description: '60-min call', highlighted: true },
      { id: 'f2', text: 'Registration Filing', description: '', highlighted: false },
    ],
  };
  const sharedFeaturePkgB = {
    ...INITIAL_PACKAGES[1],
    id: 'cmp-b',
    features: [
      { id: 'f3', text: '  discovery   call ', description: '90-min call', highlighted: true },
      { id: 'f4', text: 'Financial Modeling', description: '3-year projections', highlighted: true },
    ],
  };

  const allRows = buildComparisonFeatureRows([sharedFeaturePkgA, sharedFeaturePkgB]);
  assert.equal(allRows.length, 3);
  assert.equal(allRows[0].label, 'Discovery Call');
  assert.equal(allRows[0].isSharedByAll, true);
  assert.equal(allRows[0].cells[0].included, true);
  assert.equal(allRows[0].cells[1].included, true);
  assert.equal(allRows[1].label, 'Registration Filing');
  assert.equal(allRows[1].isSharedByAll, false);
  assert.equal(allRows[1].cells[0].included, true);
  assert.equal(allRows[1].cells[1].included, false);

  const diffRows = buildComparisonFeatureRows([sharedFeaturePkgA, sharedFeaturePkgB], {
    differencesOnly: true,
  });
  assert.equal(diffRows.length, 2);
  assert.ok(diffRows.every((r) => !r.isSharedByAll));
});

test('Google Sheets webhook validates Apps Script URLs strictly and formats all lead types uniformly', async () => {
  const {
    DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL,
    buildAppointmentSheetPayload,
    buildContactInquirySheetPayload,
    buildPackageEnquirySheetPayload,
    isValidGoogleSheetsWebhookUrl,
    resolveGoogleSheetsWebhookUrl,
  } = await import('./googleSheets');
  const { INITIAL_PACKAGE_ENQUIRIES } = await import('../data/packages');
  const { INITIAL_APPOINTMENTS, INITIAL_INQUIRIES } = await import('../data/catalog');

  assert.ok(
    DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL.includes(
      'AKfycbyGDLUJHwkLEuqFo_GMoqOu6Xo5xDekRsRgUSF9KKQsz43TxkeS0gnKSIkVavvpqXmF'
    )
  );
  assert.equal(isValidGoogleSheetsWebhookUrl(DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL), true);
  assert.equal(isValidGoogleSheetsWebhookUrl(''), true);
  assert.equal(isValidGoogleSheetsWebhookUrl('http://script.google.com/macros/s/abc/exec'), false);
  assert.equal(isValidGoogleSheetsWebhookUrl('https://evil.example.com/macros/s/abc/exec'), false);
  assert.equal(isValidGoogleSheetsWebhookUrl('javascript:alert(1)'), false);

  assert.equal(resolveGoogleSheetsWebhookUrl(undefined), DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL);
  assert.equal(
    resolveGoogleSheetsWebhookUrl(
      'https://script.google.com/macros/s/AKfycbxZlukac3YZzbXI0fbfZKHsOtbAkzshLTNK7swsarKMlvLBQQ1Q6U2BWxENEpNK1uh3/exec'
    ),
    DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL
  );
  assert.equal(resolveGoogleSheetsWebhookUrl(''), '');
  assert.equal(
    resolveGoogleSheetsWebhookUrl('https://script.google.com/macros/s/CUSTOM_ID_123/exec'),
    'https://script.google.com/macros/s/CUSTOM_ID_123/exec'
  );

  const pkgRow = buildPackageEnquirySheetPayload(INITIAL_PACKAGE_ENQUIRIES[0]);
  assert.equal(pkgRow.leadType, 'Package Enquiry');
  assert.equal(pkgRow.name, INITIAL_PACKAGE_ENQUIRIES[0].fullName);
  assert.equal(pkgRow.packageName, INITIAL_PACKAGE_ENQUIRIES[0].packageName);
  assert.equal(pkgRow.category, INITIAL_PACKAGE_ENQUIRIES[0].categoryName);

  const inqRow = buildContactInquirySheetPayload(INITIAL_INQUIRIES[0]);
  assert.equal(inqRow.leadType, 'Contact Inquiry');
  assert.equal(inqRow.email, INITIAL_INQUIRIES[0].email);
  assert.equal(inqRow.packageName, INITIAL_INQUIRIES[0].subject);

  const aptRow = buildAppointmentSheetPayload(INITIAL_APPOINTMENTS[0]);
  assert.equal(aptRow.leadType, 'Consultation Booking');
  assert.equal(aptRow.referenceCode, INITIAL_APPOINTMENTS[0].referenceCode);
  assert.ok(aptRow.message.includes(INITIAL_APPOINTMENTS[0].preferredDate));
});

test('generateVerticalPageMeta synthesizes optimal SEO titles (30-60 chars) and descriptions (120-160 chars) from live vertical content', async () => {
  const { generateVerticalPageMeta } = await import('./seo');
  const { INITIAL_SERVICES, VERTICAL_LIST, VERTICALS } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  const generatedTitles = new Set<string>();
  const generatedDescriptions = new Set<string>();

  for (const vertical of VERTICAL_LIST) {
    const result = generateVerticalPageMeta({
      vertical,
      services: INITIAL_SERVICES,
      faqs: INITIAL_FAQS,
      brandName: 'TiyaSo Advisory Consultation',
      region: 'India',
    });

    assert.ok(
      result.title.length >= 30 && result.title.length <= 60,
      `Expected title 30..60 chars for ${vertical.slug}, got ${result.title.length}: "${result.title}"`
    );
    assert.ok(
      result.description.length >= 120 && result.description.length <= 160,
      `Expected description 120..160 chars for ${vertical.slug}, got ${result.description.length}: "${result.description}"`
    );
    assert.ok(result.title.includes('TiyaSo'), `Title must be branded for ${vertical.slug}`);
    assert.ok(result.serviceCount > 0, `Expected active services for ${vertical.slug}`);
    assert.ok(
      result.description.includes(`${result.serviceCount}+`),
      `Description should reflect live service count for ${vertical.slug}`
    );
    assert.ok(result.keywords.length > 20, `Keywords should be populated for ${vertical.slug}`);
    assert.ok(!generatedTitles.has(result.title), `Duplicate title for ${vertical.slug}`);
    assert.ok(
      !generatedDescriptions.has(result.description),
      `Duplicate description for ${vertical.slug}`
    );
    generatedTitles.add(result.title);
    generatedDescriptions.add(result.description);
  }

  // Verify live content reactivity: adding/filtering services updates serviceCount and keywords
  const customServices = [
    {
      id: 'custom-1',
      vertical: 'business-growth' as const,
      number: 1,
      subCategory: '1. Export Licensing',
      title: 'IEC Code & Customs Advisory',
      summary: 'End-to-end import-export code registration and compliance.',
      active: true,
      createdAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    },
    {
      id: 'custom-2',
      vertical: 'business-growth' as const,
      number: 2,
      subCategory: '2. Inactive Item',
      title: 'Hidden Draft Service',
      summary: 'Should not be counted.',
      active: false,
      createdAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
    },
  ];
  const dynamicMeta = generateVerticalPageMeta({
    vertical: VERTICALS['business-growth'],
    services: customServices,
    brandName: 'TiyaSo Advisory Consultation',
  });
  assert.equal(dynamicMeta.serviceCount, 1);
  assert.ok(dynamicMeta.description.includes('1+'));
  assert.ok(dynamicMeta.keywords.includes('Export Licensing'));
  assert.ok(!dynamicMeta.keywords.includes('Hidden Draft Service'));
});

test('Google Tag Manager helpers validate container IDs strictly and push structured dataLayer events', async () => {
  const { isValidGtmContainerId, pushDataLayerEvent } = await import('./analytics');

  assert.equal(isValidGtmContainerId('GTM-ABCDEF1'), true);
  assert.equal(isValidGtmContainerId('gtm-123456'), true);
  assert.equal(isValidGtmContainerId(''), false);
  assert.equal(isValidGtmContainerId('%VITE_GTM_ID%'), false);
  assert.equal(isValidGtmContainerId('G-12345678'), false);
  assert.equal(isValidGtmContainerId('GTM-INVALID!@#'), false);

  const mockLayer: Record<string, unknown>[] = [];
  const pushed = pushDataLayerEvent(
    'generate_lead',
    { lead_type: 'package_enquiry', vertical: 'ngo-growth' },
    mockLayer
  );
  assert.equal(pushed, true);
  assert.equal(mockLayer.length, 1);
  assert.equal(mockLayer[0].event, 'generate_lead');
  assert.equal(mockLayer[0].lead_type, 'package_enquiry');
  assert.equal(mockLayer[0].vertical, 'ngo-growth');
  assert.equal(typeof mockLayer[0].timestamp, 'string');

  assert.equal(pushDataLayerEvent('   ', {}, mockLayer), false);
  assert.equal(mockLayer.length, 1);
});

test('Zod enquiry schemas enforce real-time field validation and gate Google Sheets webhook triggers', async () => {
  const {
    validateContactInquiryField,
    validateContactInquiryWithZod,
    validatePackageEnquiryField,
    validatePackageEnquiryWithZod,
  } = await import('./enquirySchemas');
  const { DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL, sendLeadToGoogleSheets } = await import(
    './googleSheets'
  );

  // Real-time email & required field validation for Package Enquiry
  assert.ok(validatePackageEnquiryField('email', 'not-an-email'));
  assert.ok(validatePackageEnquiryField('email', ''));
  assert.equal(validatePackageEnquiryField('email', 'founder@tiyaso.com'), undefined);
  assert.ok(validatePackageEnquiryField('fullName', 'A'));
  assert.equal(validatePackageEnquiryField('fullName', 'Rajesh Verma'), undefined);
  assert.ok(validatePackageEnquiryField('phone', '123'));
  assert.equal(validatePackageEnquiryField('phone', '+91 98110 42780'), undefined);

  const validPkg = validatePackageEnquiryWithZod({
    fullName: 'Rajesh Verma',
    phone: '+91 98110 42780',
    email: 'rajesh@enterprise.in',
    city: 'Noida',
    message: 'Looking for Business Growth Package details and timeline.',
  });
  assert.equal(validPkg.success, true);
  assert.deepEqual(validPkg.errors, {});

  // Real-time validation for Contact / Vertical Enquiry
  assert.ok(validateContactInquiryField('email', 'bad@'));
  assert.equal(validateContactInquiryField('email', 'director@ngo.org'), undefined);
  assert.equal(validateContactInquiryField('phone', ''), undefined);
  assert.ok(validateContactInquiryField('phone', 'abc'));
  const invalidContact = validateContactInquiryWithZod({
    name: '',
    email: 'invalid-email',
    phone: '',
    vertical: 'ngo-growth',
    subject: 'Hi',
    message: 'Short',
  });
  assert.equal(invalidContact.success, false);
  assert.ok(invalidContact.errors.name);
  assert.ok(invalidContact.errors.email);
  assert.ok(invalidContact.errors.subject);
  assert.ok(invalidContact.errors.message);

  // Google Sheets trigger strictly blocks malformed email or missing required fields via Zod
  const blockedByZod = await sendLeadToGoogleSheets(DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL, {
    timestamp: new Date().toISOString(),
    date: '28/11/2026',
    referenceCode: 'PKG-1001',
    leadType: 'Package Enquiry',
    name: 'Rajesh Verma',
    phone: '+91 98110 42780',
    email: 'malformed-email',
    city: 'Noida',
    category: 'Business Growth',
    packageName: 'Business Growth Package',
    price: 'Contact for Price',
    message: 'Interested in package details.',
    status: 'New',
    sourceUrl: 'https://tiyaso.com/packages',
  });
  assert.equal(blockedByZod.sent, false);
  assert.ok(blockedByZod.reason?.includes('Validation failed'));
});

test('NewsletterSignup Zod validation normalizes valid emails and builds valid Google Sheets payloads', async () => {
  const { googleSheetLeadPayloadSchema, validateNewsletterEmailWithZod } = await import(
    './enquirySchemas'
  );
  const {
    DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL,
    buildNewsletterSubscriberSheetPayload,
    sendLeadToGoogleSheets,
  } = await import('./googleSheets');

  // Rejects empty, invalid, and overly long emails
  assert.equal(validateNewsletterEmailWithZod('').success, false);
  assert.equal(validateNewsletterEmailWithZod('not-an-email').success, false);
  assert.equal(validateNewsletterEmailWithZod(`${'a'.repeat(155)}@example.com`).success, false);

  // Accepts and normalizes valid emails
  const valid = validateNewsletterEmailWithZod('  Founder@TiyaSo.COM  ');
  assert.equal(valid.success, true);
  assert.equal(valid.email, 'founder@tiyaso.com');

  // Builds a Google Sheets row conforming to the strict Zod webhook payload schema
  const payload = buildNewsletterSubscriberSheetPayload({
    id: 'sub-1764300000000',
    email: valid.email!,
    subscribedAt: '2026-11-28T06:15:00.000Z',
    active: true,
  });
  assert.equal(payload.leadType, 'Newsletter Signup');
  assert.equal(payload.email, 'founder@tiyaso.com');
  assert.equal(googleSheetLeadPayloadSchema.safeParse(payload).success, true);

  // Pre-dispatch Zod guard blocks malformed newsletter email before Google Sheets fetch
  const blocked = await sendLeadToGoogleSheets(DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL, {
    ...payload,
    email: 'invalid-newsletter-email',
  });
  assert.equal(blocked.sent, false);
  assert.ok(blocked.reason?.includes('Validation failed'));
});

test('ClientTestimonial Zod schema validates text & client logos and RBAC enforces manage_testimonials', async () => {
  const { isValidTestimonialLogoUrl, validateTestimonialWithZod } = await import(
    './enquirySchemas'
  );

  // RBAC permissions for Client Testimonials CMS
  assert.equal(hasPermission('super_admin', 'manage_testimonials'), true);
  assert.equal(hasPermission('content_editor', 'manage_testimonials'), true);
  assert.equal(hasPermission('operations_manager', 'manage_testimonials'), false);
  assert.equal(hasPermission('compliance_auditor', 'manage_testimonials'), false);

  // Logo URL & data-URL security checks
  assert.equal(isValidTestimonialLogoUrl(''), true);
  assert.equal(isValidTestimonialLogoUrl('https://cdn.example.in/logo.png'), true);
  assert.equal(isValidTestimonialLogoUrl('/assets/client-logo.webp'), true);
  assert.equal(
    isValidTestimonialLogoUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA'),
    true
  );
  assert.equal(isValidTestimonialLogoUrl('javascript:alert(1)'), false);
  assert.equal(isValidTestimonialLogoUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isValidTestimonialLogoUrl('//evil.example.com/logo.png'), false);

  // Rejects incomplete text and unsafe logo URL
  const invalid = validateTestimonialWithZod({
    name: 'A',
    role: '',
    organization: 'X',
    city: '',
    vertical: 'business-growth',
    quote: 'Too short',
    outcome: 'Ok',
    logoUrl: 'javascript:alert(1)',
    active: true,
    order: 0,
  });
  assert.equal(invalid.success, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.role);
  assert.ok(invalid.errors.organization);
  assert.ok(invalid.errors.city);
  assert.ok(invalid.errors.quote);
  assert.ok(invalid.errors.outcome);
  assert.ok(invalid.errors.logoUrl);
  assert.ok(invalid.errors.order);

  // Accepts valid full testimonial with uploaded PNG logo data URL
  const valid = validateTestimonialWithZod({
    name: '  Rohan Kulkarni  ',
    role: 'Founder & CEO',
    organization: 'Kulkarni Agro Ventures',
    city: 'Pune',
    vertical: 'business-growth',
    quote:
      'TiyaSo Advisory rebuilt our investor financial model and franchise onboarding playbook within two quarters.',
    outcome: '5 New Regional Franchisees Signed',
    metricValue: '5 Outlets',
    metricLabel: 'Signed across Maharashtra in 6 months',
    engagementScope: 'Franchise Model & Pitch Deck',
    timeframe: '6 Months',
    logoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA',
    active: true,
    order: 1,
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data?.name, 'Rohan Kulkarni');
  assert.equal(valid.data?.active, true);
  assert.equal(valid.data?.order, 1);
});

test('Admin auth policy enforces strong passwords, email normalization, and credential rotation rules', async () => {
  const {
    DEFAULT_ADMIN_EMAIL,
    adminLoginSchema,
    adminSetupSchema,
    adminUpdateCredentialsSchema,
    evaluatePasswordStrength,
  } = await import('./adminAuthPolicy');

  assert.equal(DEFAULT_ADMIN_EMAIL, 'nts2tech@gmail.com');

  // Password strength evaluation
  const empty = evaluatePasswordStrength('');
  assert.equal(empty.score, 0);
  assert.equal(empty.isValid, false);

  const weak = evaluatePasswordStrength('password123');
  assert.equal(weak.isValid, false);
  assert.equal(weak.checks.hasUpper, false);
  assert.equal(weak.checks.hasSymbol, false);

  const strongTen = evaluatePasswordStrength('Abcd#12345');
  assert.equal(strongTen.isValid, true);
  assert.equal(strongTen.score, 3);
  assert.equal(strongTen.label, 'Strong');

  const enterpriseTwelve = evaluatePasswordStrength('TiyaSo#2026!Admin');
  assert.equal(enterpriseTwelve.isValid, true);
  assert.equal(enterpriseTwelve.score, 4);
  assert.equal(enterpriseTwelve.label, 'Enterprise');

  // Login schema normalizes email and requires password
  const loginOk = adminLoginSchema.safeParse({
    email: '  NTS2TECH@GMAIL.COM  ',
    password: 'Sample#Password99',
  });
  assert.equal(loginOk.success, true);
  if (loginOk.success) {
    assert.equal(loginOk.data.email, 'nts2tech@gmail.com');
  }
  assert.equal(
    adminLoginSchema.safeParse({ email: 'not-an-email', password: '' }).success,
    false
  );

  // First-run setup requires strong password and matching confirmation
  assert.equal(
    adminSetupSchema.safeParse({
      email: 'nts2tech@gmail.com',
      password: 'weak',
      confirmPassword: 'weak',
    }).success,
    false
  );
  assert.equal(
    adminSetupSchema.safeParse({
      email: 'nts2tech@gmail.com',
      password: 'Sample#Password99',
      confirmPassword: 'Different#Password99',
    }).success,
    false
  );
  assert.equal(
    adminSetupSchema.safeParse({
      email: 'nts2tech@gmail.com',
      password: 'Sample#Password99',
      confirmPassword: 'Sample#Password99',
    }).success,
    true
  );

  // Credential update supports email-only, password-only, or both, and requires currentPassword
  assert.equal(
    adminUpdateCredentialsSchema.safeParse({
      currentPassword: '',
      newEmail: 'director@tiyaso.com',
    }).success,
    false
  );
  assert.equal(
    adminUpdateCredentialsSchema.safeParse({
      currentPassword: 'Sample#Password99',
    }).success,
    false
  );
  assert.equal(
    adminUpdateCredentialsSchema.safeParse({
      currentPassword: 'Sample#Password99',
      newEmail: 'director@tiyaso.com',
    }).success,
    true
  );
  assert.equal(
    adminUpdateCredentialsSchema.safeParse({
      currentPassword: 'Sample#Password99',
      newPassword: 'Updated#Password2026',
      confirmPassword: 'Updated#Password2026',
    }).success,
    true
  );
  assert.equal(
    adminUpdateCredentialsSchema.safeParse({
      currentPassword: 'Sample#Password99',
      newPassword: 'Updated#Password2026',
      confirmPassword: 'Mismatch#Password2026',
    }).success,
    false
  );
});

test('Forgot Password & Reset Password schemas enforce valid emails, token length, strong passwords, and email masking', async () => {
  const {
    adminForgotPasswordSchema,
    adminGoogleResetPasswordSchema,
    adminResetPasswordSchema,
    maskAdminEmail,
  } = await import('./adminAuthPolicy');

  // Forgot password email validation & normalization
  const forgotOk = adminForgotPasswordSchema.safeParse({
    email: '  NTS2TECH@GMAIL.COM  ',
  });
  assert.equal(forgotOk.success, true);
  if (forgotOk.success) {
    assert.equal(forgotOk.data.email, 'nts2tech@gmail.com');
  }
  assert.equal(adminForgotPasswordSchema.safeParse({ email: 'bad-email' }).success, false);

  // Single-use token reset validation
  assert.equal(
    adminResetPasswordSchema.safeParse({
      email: 'nts2tech@gmail.com',
      token: 'short',
      newPassword: 'Recovered#Password2026',
      confirmPassword: 'Recovered#Password2026',
    }).success,
    false
  );
  assert.equal(
    adminResetPasswordSchema.safeParse({
      email: 'nts2tech@gmail.com',
      token: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
      newPassword: 'weak',
      confirmPassword: 'weak',
    }).success,
    false
  );
  assert.equal(
    adminResetPasswordSchema.safeParse({
      email: 'nts2tech@gmail.com',
      token: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
      newPassword: 'Recovered#Password2026',
      confirmPassword: 'Mismatch#Password2026',
    }).success,
    false
  );
  assert.equal(
    adminResetPasswordSchema.safeParse({
      email: 'nts2tech@gmail.com',
      token: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
      newPassword: 'Recovered#Password2026',
      confirmPassword: 'Recovered#Password2026',
    }).success,
    true
  );

  // Google-verified reset validation
  assert.equal(
    adminGoogleResetPasswordSchema.safeParse({
      idToken: 'short',
      newPassword: 'Recovered#Password2026',
      confirmPassword: 'Recovered#Password2026',
    }).success,
    false
  );
  assert.equal(
    adminGoogleResetPasswordSchema.safeParse({
      idToken: 'eyJhbGciOiJSUzI1NiIsImtpZCI6InRlc3QifQ.payload.signature',
      newPassword: 'Recovered#Password2026',
      confirmPassword: 'Recovered#Password2026',
    }).success,
    true
  );

  // Email masking
  assert.equal(maskAdminEmail('nts2tech@gmail.com'), 'nt***h@gmail.com');
  assert.equal(maskAdminEmail('ab@tiyaso.com'), 'a***@tiyaso.com');
  assert.equal(maskAdminEmail('invalid'), '***');
});

test('Theme utility resolves saved localStorage preferences, falls back to system preference, and toggles cleanly', async () => {
  const {
    THEME_STORAGE_KEY,
    getNextTheme,
    isValidThemeMode,
    resolveInitialTheme,
  } = await import('./theme');

  assert.equal(THEME_STORAGE_KEY, 'tiyaso_theme');
  assert.equal(isValidThemeMode('dark'), true);
  assert.equal(isValidThemeMode('light'), true);
  assert.equal(isValidThemeMode('auto'), false);

  // Explicit localStorage preference overrides system preference
  assert.equal(resolveInitialTheme('dark', false), 'dark');
  assert.equal(resolveInitialTheme('light', true), 'light');

  // Missing or invalid stored value falls back to OS preference
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme('unexpected', true), 'dark');

  // Toggle transitions
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
});

test('CSR Companies & Donors inquiry schema validates fields, enforces Firestore blueprint bounds, and builds valid Google Sheets payloads', async () => {
  const {
    CSR_BUDGET_BANDS,
    CSR_DONOR_TYPES,
    CSR_FOCUS_AREAS,
    formatCsrDonorInquiryRecord,
    googleSheetLeadPayloadSchema,
    validateCsrDonorInquiryField,
    validateCsrDonorInquiryWithZod,
  } = await import('./enquirySchemas');
  const { buildCsrDonorInquirySheetPayload } = await import('./googleSheets');

  // Real-time field validation catches invalid inputs and passes clean inputs
  assert.ok(validateCsrDonorInquiryField('organizationName', 'A'));
  assert.equal(
    validateCsrDonorInquiryField('organizationName', 'Bharat Infra Corp Ltd.'),
    undefined
  );
  assert.ok(validateCsrDonorInquiryField('email', 'not-an-email'));
  assert.equal(
    validateCsrDonorInquiryField('email', 'csr@bharatinfra.in'),
    undefined
  );
  assert.ok(validateCsrDonorInquiryField('phone', '123'));
  assert.equal(
    validateCsrDonorInquiryField('phone', '+91 98110 42780'),
    undefined
  );
  assert.ok(validateCsrDonorInquiryField('objectives', 'Too short'));
  assert.equal(
    validateCsrDonorInquiryField(
      'objectives',
      'Seeking CSR-1 verified education NGO partners in Uttar Pradesh and Bihar.'
    ),
    undefined
  );

  // Full schema rejects missing/short required fields
  const invalid = validateCsrDonorInquiryWithZod({
    organizationName: '',
    donorType: CSR_DONOR_TYPES[0],
    contactName: 'X',
    designation: '',
    email: 'invalid',
    phone: '12',
    geography: '',
    focusArea: CSR_FOCUS_AREAS[0],
    budgetBand: CSR_BUDGET_BANDS[1],
    registrationOrTimeline: '',
    objectives: 'Short brief',
  });
  assert.equal(invalid.success, false);
  assert.ok(invalid.errors.organizationName);
  assert.ok(invalid.errors.contactName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.geography);
  assert.ok(invalid.errors.objectives);

  // Valid CSR & Donor submission formats within Firestore ContactInquiry limits
  const valid = validateCsrDonorInquiryWithZod({
    organizationName: 'Surya Energy Ventures Ltd.',
    donorType: CSR_DONOR_TYPES[0],
    contactName: 'Ananya Deshmukh',
    designation: 'Head of CSR',
    email: 'ananya.csr@suryaenergy.in',
    phone: '+91 98201 55420',
    geography: 'Maharashtra & Madhya Pradesh',
    focusArea: CSR_FOCUS_AREAS[2],
    budgetBand: CSR_BUDGET_BANDS[2],
    registrationOrTimeline: 'FY 2026-27 Q2',
    objectives:
      'Looking for 12A/80G/CSR-1 compliant NGO partners for rural skill development and women livelihood centers with quarterly impact audits.',
  });
  assert.equal(valid.success, true);
  assert.ok(valid.data);

  const formatted = formatCsrDonorInquiryRecord(valid.data);
  assert.ok(formatted.name.length >= 2 && formatted.name.length <= 120);
  assert.ok(formatted.subject.length >= 2 && formatted.subject.length <= 180);
  assert.ok(formatted.message.length >= 5 && formatted.message.length <= 2500);
  assert.ok(formatted.subject.includes('[CSR / Donor]'));
  assert.ok(formatted.message.includes('Surya Energy Ventures Ltd.'));
  assert.ok(formatted.message.includes('FY 2026-27 Q2'));

  // Google Sheets payload conforms strictly to googleSheetLeadPayloadSchema
  const inquiry = {
    id: 'csr-1760000000000',
    name: formatted.name,
    email: valid.data.email,
    phone: valid.data.phone,
    vertical: 'csr-donor',
    subject: formatted.subject,
    message: formatted.message,
    status: 'new' as const,
    createdAt: '2026-11-28T10:00:00.000Z',
  };
  const sheetPayload = buildCsrDonorInquirySheetPayload(inquiry, valid.data);
  assert.equal(sheetPayload.leadType, 'CSR / Donor Inquiry');
  assert.equal(sheetPayload.price, CSR_BUDGET_BANDS[2]);
  assert.ok(sheetPayload.city.includes('Surya Energy Ventures Ltd.'));
  assert.equal(googleSheetLeadPayloadSchema.safeParse(sheetPayload).success, true);
});

test('StatsCounter easing, interpolation, formatting, and KPI dataset helpers work accurately', async () => {
  const {
    buildHomepageStats,
    easeOutCubic,
    formatStatValue,
    interpolateStatValue,
  } = await import('./statsCounter');

  // Easing curve bounds & monotonicity
  assert.equal(easeOutCubic(-0.2), 0);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(1.5), 1);
  assert.ok(easeOutCubic(0.5) > 0.5 && easeOutCubic(0.5) < 1);

  // Interpolation respects integer and decimal precision
  assert.equal(interpolateStatValue(850, 0, 0), 0);
  assert.equal(interpolateStatValue(850, 1, 0), 850);
  assert.equal(interpolateStatValue(96.4, 1, 1), 96.4);
  const midDecimal = interpolateStatValue(96.4, 0.5, 1);
  assert.ok(midDecimal > 50 && midDecimal < 96.4);
  assert.equal(interpolateStatValue(-10, 0.5, 0), 0);

  // Indian locale grouping & prefix/suffix formatting
  assert.equal(formatStatValue(2400, { suffix: '+' }), '2,400+');
  assert.equal(formatStatValue(850, { suffix: '+' }), '850+');
  assert.equal(formatStatValue(96.4, { suffix: '%', decimals: 1 }), '96.4%');
  assert.equal(formatStatValue(96, { suffix: '%', decimals: 1 }), '96.0%');

  // Homepage KPI builder includes core requested indicators and live catalog count
  const stats = buildHomepageStats({
    activeServicesCount: 120,
    consultationsCount: 15,
  });
  assert.equal(stats.length, 4);
  assert.equal(stats[0].label, 'Clients Assisted');
  assert.equal(stats[0].value, 850);
  assert.equal(stats[1].label, 'Consultations Held');
  assert.equal(stats[1].value, 2415);
  assert.equal(stats[2].label, 'Success Rate');
  assert.equal(stats[2].value, 96.4);
  assert.equal(stats[2].decimals, 1);
  assert.equal(stats[3].label, 'Advisory Services');
  assert.equal(stats[3].value, 120);
});

test('ProjectOutcomes dataset computes Completed, In Progress, and Scaling shares summing cleanly to 100.0% across verticals', async () => {
  const {
    OUTCOME_FILTER_OPTIONS,
    buildProjectOutcomeBreakdown,
    computeOutcomeSlices,
  } = await import('./projectOutcomes');

  // Largest-remainder rounding guarantees 100.0% sum even for non-terminating ratios
  const uneven = computeOutcomeSlices({
    completed: 1,
    'in-progress': 1,
    scaling: 1,
  });
  assert.equal(uneven.totalMandates, 3);
  const unevenSum = uneven.items.reduce((acc, i) => acc + i.percentage, 0);
  assert.equal(Number(unevenSum.toFixed(1)), 100.0);

  // Zero totals degrade cleanly without NaN
  const empty = computeOutcomeSlices({
    completed: 0,
    'in-progress': 0,
    scaling: 0,
  });
  assert.equal(empty.totalMandates, 0);
  assert.ok(empty.items.every((i) => i.percentage === 0));

  // Every vertical filter produces 3 named stages summing to 100.0%
  for (const option of OUTCOME_FILTER_OPTIONS) {
    const data = buildProjectOutcomeBreakdown({ filter: option.key });
    assert.equal(data.items.length, 3);
    assert.deepEqual(
      data.items.map((i) => i.label),
      ['Completed', 'In Progress', 'Scaling']
    );
    assert.ok(data.totalMandates > 0);
    const totalPct = data.items.reduce((acc, i) => acc + i.percentage, 0);
    assert.equal(Number(totalPct.toFixed(1)), 100.0);
  }

  // All-verticals baseline matches 850 total mandates and folds in live non-cancelled appointments
  const baseAll = buildProjectOutcomeBreakdown({ filter: 'all' });
  assert.equal(baseAll.totalMandates, 850);

  const withLive = buildProjectOutcomeBreakdown({
    filter: 'ngo-growth',
    appointments: [
      { vertical: 'ngo-growth', status: 'completed' },
      { vertical: 'ngo-growth', status: 'confirmed' },
      { vertical: 'ngo-growth', status: 'cancelled' },
      { vertical: 'business-growth', status: 'completed' },
    ],
  });
  const baseNgo = buildProjectOutcomeBreakdown({ filter: 'ngo-growth' });
  assert.equal(withLive.totalMandates, baseNgo.totalMandates + 2);
  assert.equal(withLive.items[0].count, baseNgo.items[0].count + 1);
  assert.equal(withLive.items[1].count, baseNgo.items[1].count + 1);
});

test('Image Core Web Vitals resolver automatically applies loading="lazy" and decoding="async" for non-hero images', async () => {
  const { resolveImagePerformanceAttrs } = await import('./imagePerformance');

  // Default (non-hero) images automatically get lazy loading + async decoding
  const defaultAttrs = resolveImagePerformanceAttrs();
  assert.deepEqual(defaultAttrs, {
    loading: 'lazy',
    decoding: 'async',
    fetchPriority: 'auto',
  });

  // Explicit isHero=false also enforces lazy + async
  const explicitNonHero = resolveImagePerformanceAttrs({ isHero: false });
  assert.equal(explicitNonHero.loading, 'lazy');
  assert.equal(explicitNonHero.decoding, 'async');
  assert.equal(explicitNonHero.fetchPriority, 'auto');

  // Hero / priority above-the-fold images stay eager + sync + high fetchPriority for LCP
  const heroAttrs = resolveImagePerformanceAttrs({ isHero: true });
  assert.deepEqual(heroAttrs, {
    loading: 'eager',
    decoding: 'sync',
    fetchPriority: 'high',
  });

  const priorityAlias = resolveImagePerformanceAttrs({ priority: true });
  assert.deepEqual(priorityAlias, heroAttrs);

  // Explicit attribute overrides are still respected when needed
  const overridden = resolveImagePerformanceAttrs({
    isHero: false,
    fetchPriority: 'low',
  });
  assert.equal(overridden.loading, 'lazy');
  assert.equal(overridden.decoding, 'async');
  assert.equal(overridden.fetchPriority, 'low');
});

test('ReadingProgressBar helpers match Blog & Service routes and compute clamped scroll percentages accurately', async () => {
  const {
    computeScrollProgress,
    formatReadingProgressPercent,
    isReadingProgressRoute,
  } = await import('./readingProgress');

  // Active on Blog index, Blog articles, Services hub, and all 4 Service vertical pages
  assert.equal(isReadingProgressRoute('/blog'), true);
  assert.equal(isReadingProgressRoute('/blog/csr-1-12a-80g-readiness-checklist'), true);
  assert.equal(isReadingProgressRoute('/', 'csr-1-12a-80g-readiness-checklist'), true);
  assert.equal(isReadingProgressRoute('/services'), true);
  assert.equal(isReadingProgressRoute('/services/business-growth'), true);
  assert.equal(isReadingProgressRoute('/services/ngo-growth'), true);
  assert.equal(isReadingProgressRoute('/services/play-school'), true);
  assert.equal(isReadingProgressRoute('/services/election-campaign'), true);

  // Hidden on non-editorial routes and 404 pages
  assert.equal(isReadingProgressRoute('/'), false);
  assert.equal(isReadingProgressRoute('/about'), false);
  assert.equal(isReadingProgressRoute('/packages'), false);
  assert.equal(isReadingProgressRoute('/contact'), false);
  assert.equal(isReadingProgressRoute('/admin'), false);
  assert.equal(isReadingProgressRoute('/blog', null, true), false);

  // Scroll math clamping & edge cases
  assert.equal(
    computeScrollProgress({ scrollTop: 0, scrollHeight: 3000, clientHeight: 1000 }),
    0
  );
  assert.equal(
    computeScrollProgress({ scrollTop: 1000, scrollHeight: 3000, clientHeight: 1000 }),
    0.5
  );
  assert.equal(
    computeScrollProgress({ scrollTop: 2000, scrollHeight: 3000, clientHeight: 1000 }),
    1
  );
  // Mobile overscroll bounce clamps cleanly to [0, 1]
  assert.equal(
    computeScrollProgress({ scrollTop: -60, scrollHeight: 3000, clientHeight: 1000 }),
    0
  );
  assert.equal(
    computeScrollProgress({ scrollTop: 2600, scrollHeight: 3000, clientHeight: 1000 }),
    1
  );
  // Short pages with no scroll room return 0 without NaN/Infinity
  assert.equal(
    computeScrollProgress({ scrollTop: 0, scrollHeight: 800, clientHeight: 1000 }),
    0
  );

  // ARIA integer percentage formatting
  assert.equal(formatReadingProgressPercent(0), 0);
  assert.equal(formatReadingProgressPercent(0.376), 38);
  assert.equal(formatReadingProgressPercent(1), 100);
  assert.equal(formatReadingProgressPercent(Number.NaN), 0);
});

test('Dev SEO audit hook helpers detect missing description and og:image tags on main routes and skip /admin', async () => {
  const {
    auditRouteSeoMeta,
    formatSeoAuditWarningMessage,
    isMainPublicSeoRoute,
  } = await import('./seoAudit');
  const { buildPageSeoMeta } = await import('./seo');
  const {
    DEFAULT_SITE_CONFIG,
    INITIAL_BLOG_POSTS,
    INITIAL_SERVICES,
  } = await import('../data/catalog');

  // Main public routes are audited; /admin is skipped
  assert.equal(isMainPublicSeoRoute('/'), true);
  assert.equal(isMainPublicSeoRoute('/services/business-growth'), true);
  assert.equal(isMainPublicSeoRoute('/privacy-policy'), true);
  assert.equal(isMainPublicSeoRoute('/terms-and-conditions'), true);
  assert.equal(isMainPublicSeoRoute('/admin'), false);
  assert.equal(isMainPublicSeoRoute('/admin/settings'), false);

  // Missing essential tags produce actionable warnings
  const missingAll = auditRouteSeoMeta('/packages', {
    description: '',
    ogDescription: null,
    ogImage: '',
  });
  assert.deepEqual(
    missingAll.map((w) => w.code),
    ['missing-description', 'missing-og-description', 'missing-og-image']
  );
  const formatted = formatSeoAuditWarningMessage('/packages', missingAll);
  assert.ok(formatted.includes('[SEO Audit]'));
  assert.ok(formatted.includes('meta[name="description"]'));
  assert.ok(formatted.includes('meta[property="og:image"]'));

  // Invalid og:image value is flagged
  const invalidOg = auditRouteSeoMeta('/about', {
    description: 'Valid description for About TiyaSo Advisory Consultation.',
    ogDescription: 'Valid OG description for About TiyaSo Advisory Consultation.',
    ogImage: 'not-a-valid-image-url',
  });
  assert.deepEqual(
    invalidOg.map((w) => w.code),
    ['invalid-og-image']
  );

  // /admin produces zero warnings even when tags are absent
  assert.deepEqual(
    auditRouteSeoMeta('/admin', { description: '', ogDescription: '', ogImage: '' }),
    []
  );

  // Every main site route produced by buildPageSeoMeta passes the audit cleanly
  const mainRoutes = [
    '/',
    '/about',
    '/services',
    '/packages',
    '/services/business-growth',
    '/services/play-school',
    '/services/election-campaign',
    '/services/ngo-growth',
    '/blog',
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
  ];
  for (const route of mainRoutes) {
    const meta = buildPageSeoMeta(route, {
      siteConfig: DEFAULT_SITE_CONFIG,
      blogPosts: INITIAL_BLOG_POSTS,
      services: INITIAL_SERVICES,
      baseUrl: 'https://tiyaso.com',
    });
    const warnings = auditRouteSeoMeta(route, {
      description: meta.description,
      ogDescription: meta.description,
      ogImage: meta.ogImage,
    });
    assert.deepEqual(warnings, [], `Expected zero SEO audit warnings on ${route}`);
  }
});

test('sitemap.config.ts automatically crawls static & published blog routes and generates valid XML excluding /admin', async () => {
  const { crawlAppRoutes, generateSitemapXml } = await import('../../sitemap.config');
  const entries = crawlAppRoutes(process.cwd(), '2026-11-30');
  const paths = entries.map((e) => e.path);

  assert.ok(paths.includes('/'));
  assert.ok(paths.includes('/about'));
  assert.ok(paths.includes('/services'));
  assert.ok(paths.includes('/packages'));
  assert.ok(paths.includes('/shop'));
  assert.ok(paths.includes('/services/business-growth'));
  assert.ok(paths.includes('/services/play-school'));
  assert.ok(paths.includes('/services/election-campaign'));
  assert.ok(paths.includes('/services/ngo-growth'));
  assert.ok(paths.includes('/services/digital-india'));
  assert.ok(paths.includes('/blog'));
  assert.ok(paths.includes('/blog/csr-1-12a-80g-readiness-checklist'));
  assert.ok(paths.includes('/contact'));
  assert.ok(paths.includes('/privacy-policy'));
  assert.ok(paths.includes('/terms-and-conditions'));
  assert.ok(!paths.includes('/admin'), 'Sitemap must exclude private /admin route');
  assert.equal(entries.length, 20);

  const xml = generateSitemapXml({
    siteUrl: 'https://tiyaso.com/',
    rootDir: process.cwd(),
    defaultLastMod: '2026-11-30',
  });
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<loc>https://tiyaso.com/</loc>'));
  assert.ok(xml.includes('<loc>https://tiyaso.com/privacy-policy</loc>'));
  assert.ok(xml.includes('<loc>https://tiyaso.com/terms-and-conditions</loc>'));
  assert.ok(xml.includes('<loc>https://tiyaso.com/blog/plan-montessori-play-school-90-days</loc>'));
  assert.ok(!xml.includes('/admin'));
});

test('sessionCache caches advisory datasets in sessionStorage with TTL expiry, invalidation, and storage-error resilience', async () => {
  const {
    ADVISORY_SESSION_CACHE_KEYS,
    SESSION_CACHE_PREFIX,
    buildSessionCacheStorageKey,
    clearAdvisorySessionCache,
    invalidateSessionCache,
    isSessionCacheFresh,
    readSessionCache,
    writeSessionCache,
  } = await import('./sessionCache');

  // Lightweight in-memory Storage mock matching window.sessionStorage
  const backing = new Map<string, string>();
  const mockStorage = {
    get length() {
      return backing.size;
    },
    getItem(k: string) {
      return backing.has(k) ? (backing.get(k) ?? null) : null;
    },
    setItem(k: string, v: string) {
      backing.set(k, v);
    },
    removeItem(k: string) {
      backing.delete(k);
    },
    key(index: number) {
      return Array.from(backing.keys())[index] ?? null;
    },
  };

  const t0 = 1_700_000_000_000;
  const sampleServices = [
    { id: 'svc-1', title: 'Business Growth Advisory', number: 1 },
    { id: 'svc-2', title: 'Play School Setup', number: 2 },
  ];

  // Miss on empty storage
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0,
    }),
    null
  );
  assert.equal(
    isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0,
    }),
    false
  );

  // Write and read fresh hit within TTL
  const wrote = writeSessionCache(
    ADVISORY_SESSION_CACHE_KEYS.services,
    sampleServices,
    { storage: mockStorage, now: t0, ttlMs: 60_000 }
  );
  assert.equal(wrote, true);
  assert.equal(
    isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0 + 30_000,
    }),
    true
  );
  assert.deepEqual(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0 + 30_000,
    }),
    sampleServices
  );

  // Stricter maxAgeMs triggers expiry & eviction even before envelope expiresAt
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0 + 25_000,
      maxAgeMs: 20_000,
    }),
    null
  );
  assert.equal(
    backing.has(buildSessionCacheStorageKey(ADVISORY_SESSION_CACHE_KEYS.services)),
    false
  );

  // Envelope TTL expiration automatically evicts stale entry
  writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, sampleServices, {
    storage: mockStorage,
    now: t0,
    ttlMs: 10_000,
  });
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0 + 10_000,
    }),
    null
  );
  assert.equal(
    backing.has(buildSessionCacheStorageKey(ADVISORY_SESSION_CACHE_KEYS.services)),
    false
  );

  // Corrupted JSON and version-mismatched envelopes are safely evicted
  const faqKey = buildSessionCacheStorageKey(ADVISORY_SESSION_CACHE_KEYS.faqs);
  mockStorage.setItem(faqKey, '{broken-json');
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs, { storage: mockStorage, now: t0 }),
    null
  );
  assert.equal(backing.has(faqKey), false);

  mockStorage.setItem(
    faqKey,
    JSON.stringify({ version: 999, cachedAt: t0, expiresAt: t0 + 60_000, data: [] })
  );
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs, { storage: mockStorage, now: t0 }),
    null
  );
  assert.equal(backing.has(faqKey), false);

  // Targeted invalidation & prefix-scoped clear leave unrelated session keys intact
  mockStorage.setItem('unrelated_app_key', 'keep-me');
  writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, sampleServices, {
    storage: mockStorage,
    now: t0,
  });
  writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials, [{ id: 't1' }], {
    storage: mockStorage,
    now: t0,
  });
  invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, mockStorage);
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, {
      storage: mockStorage,
      now: t0,
    }),
    null
  );
  assert.deepEqual(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials, {
      storage: mockStorage,
      now: t0,
    }),
    [{ id: 't1' }]
  );

  clearAdvisorySessionCache(mockStorage);
  assert.equal(mockStorage.getItem('unrelated_app_key'), 'keep-me');
  assert.ok(
    Array.from(backing.keys()).every((k) => !k.startsWith(SESSION_CACHE_PREFIX))
  );

  // Quota-exceeded / throwing storage degrades gracefully without throwing
  const throwingStorage = {
    length: 0,
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
    key() {
      return null;
    },
  };
  assert.equal(
    writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, { a: 1 }, {
      storage: throwingStorage,
    }),
    false
  );
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, {
      storage: throwingStorage,
    }),
    null
  );
  assert.equal(
    readSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, { storage: null }),
    null
  );
});

test('searchHighlight splits multi-term queries safely, escapes regex chars, and windows long excerpts around matches', async () => {
  const { buildFocusedExcerpt, splitHighlightedSegments } = await import(
    './searchHighlight'
  );
  const { searchSiteContent } = await import('./validators');
  const { INITIAL_BLOG_POSTS, INITIAL_SERVICES } = await import('../data/catalog');

  // Case-insensitive highlighting preserves original casing
  const segments = splitHighlightedSegments(
    'Complete CSR Funding & 80G compliance roadmap for Indian NGOs',
    'csr funding'
  );
  assert.deepEqual(
    segments.filter((s) => s.highlighted).map((s) => s.text),
    ['CSR Funding']
  );
  assert.equal(
    segments.map((s) => s.text).join(''),
    'Complete CSR Funding & 80G compliance roadmap for Indian NGOs'
  );

  // Multi-word query highlights individual terms when non-contiguous
  const multiSegments = splitHighlightedSegments(
    'Startup India registration and MSME funding guidance',
    'startup funding'
  );
  assert.deepEqual(
    multiSegments.filter((s) => s.highlighted).map((s) => s.text),
    ['Startup', 'funding']
  );

  // Regex metacharacters in user query never throw or over-match
  const escaped = splitHighlightedSegments('Section (80G) + 12A.2 benefits', '(80G)');
  assert.deepEqual(
    escaped.filter((s) => s.highlighted).map((s) => s.text),
    ['(80G)']
  );

  // Focused excerpt centers around late matches in long descriptions
  const longText =
    'TiyaSo Advisory Consultation provides comprehensive institutional guidance across India for founders, educators, and social organizations seeking structured Montessori curriculum compliance and long-term accreditation.';
  const focused = buildFocusedExcerpt(longText, 'Montessori', 95);
  assert.ok(focused.includes('Montessori'));
  assert.ok(focused.startsWith('…'));

  // searchSiteContent returns excerpts for matched services and blog articles
  const results = searchSiteContent('CSR', INITIAL_SERVICES, INITIAL_BLOG_POSTS);
  const serviceResult = results.find((r) => r.type === 'service');
  const blogResult = results.find((r) => r.type === 'blog');
  assert.ok(serviceResult?.excerpt && serviceResult.excerpt.length > 0);
  assert.ok(blogResult?.excerpt && blogResult.excerpt.length > 0);
});

test('ContactPage Zod schema prevents empty, whitespace-only, numeric-only names, invalid phones, and meaningless text in real time', async () => {
  const { validateContactInquiryField, validateContactInquiryWithZod } = await import(
    './enquirySchemas'
  );

  // Name must include letters (supports English & Hindi Devanagari, rejects numbers/punctuation)
  assert.ok(validateContactInquiryField('name', '   '));
  assert.ok(validateContactInquiryField('name', '123456'));
  assert.ok(validateContactInquiryField('name', '---'));
  assert.equal(validateContactInquiryField('name', 'Ananya Sharma'), undefined);
  assert.equal(validateContactInquiryField('name', 'अनन्या शर्मा'), undefined);

  // Optional phone rejects incomplete or symbol-only values, accepts empty or 10-15 digit numbers
  assert.equal(validateContactInquiryField('phone', ''), undefined);
  assert.ok(validateContactInquiryField('phone', '-------'));
  assert.ok(validateContactInquiryField('phone', '98110'));
  assert.equal(validateContactInquiryField('phone', '+91 98110 42780'), undefined);

  // Subject & message reject punctuation-only or overly short values
  assert.ok(validateContactInquiryField('subject', '...'));
  assert.ok(validateContactInquiryField('message', '..........'));
  assert.equal(
    validateContactInquiryField('subject', 'NGO 12A/80G Advisory'),
    undefined
  );
  assert.equal(
    validateContactInquiryField(
      'message',
      'Need consultation for Section 8 NGO setup in Patna next month.'
    ),
    undefined
  );

  // Vertical rejects unknown values
  assert.ok(validateContactInquiryField('vertical', 'invalid-vertical'));
  assert.equal(validateContactInquiryField('vertical', 'ngo-growth'), undefined);

  // Full form validation returns trimmed clean payload when valid
  const valid = validateContactInquiryWithZod({
    name: '  Rohit Verma  ',
    email: ' rohit@enterprise.in ',
    phone: ' +91 98110 42780 ',
    vertical: 'business-growth',
    subject: '  MSME Expansion Plan  ',
    message: '  Looking for franchising and GST compliance support in Noida.  ',
  });
  assert.equal(valid.success, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.data?.name, 'Rohit Verma');
  assert.equal(valid.data?.email, 'rohit@enterprise.in');
});

test('useSeoMetaValidator inspects document.head and flags missing description or og:image meta tags', async () => {
  const { validateDocumentHeadSeoMeta } = await import(
    '../hooks/useSeoMetaValidator'
  );

  const createMockHead = (tags: Record<string, string | null>) => ({
    querySelector<T extends Element>(selector: string): T | null {
      const value = tags[selector];
      if (value === undefined) return null;
      return {
        getAttribute(attr: string) {
          return attr === 'content' ? value : null;
        },
      } as unknown as T;
    },
  });

  // Missing description and og:image triggers warnings
  const missing = validateDocumentHeadSeoMeta(
    '/services/business-growth',
    createMockHead({
      'meta[property="og:description"]': 'Valid Open Graph description',
    })
  );
  assert.deepEqual(
    missing.map((w) => w.code),
    ['missing-description', 'missing-og-image']
  );

  // Complete meta tags pass cleanly
  const valid = validateDocumentHeadSeoMeta(
    '/services/business-growth',
    createMockHead({
      'meta[name="description"]': 'Business Growth Consulting by TiyaSo Advisory.',
      'meta[property="og:description"]': 'Business Growth Consulting by TiyaSo Advisory.',
      'meta[property="og:image"]': 'https://tiyaso.com/assets/logo.png',
    })
  );
  assert.deepEqual(valid, []);
});

test('BreadcrumbNavigation route resolver dynamically builds SEO trails for static, vertical, blog, and 404 routes', async () => {
  const {
    humanizePathSegment,
    resolveRouteBreadcrumbs,
    shouldDisplayBreadcrumbs,
  } = await import('./breadcrumbs');
  const { INITIAL_BLOG_POSTS } = await import('../data/catalog');

  // Hidden on home & private admin console
  assert.equal(shouldDisplayBreadcrumbs('/'), false);
  assert.equal(shouldDisplayBreadcrumbs('/admin'), false);
  assert.deepEqual(resolveRouteBreadcrumbs('/'), []);
  assert.deepEqual(resolveRouteBreadcrumbs('/admin'), []);

  // Static pages
  assert.deepEqual(resolveRouteBreadcrumbs('/about'), [
    { label: 'Home', href: '/' },
    { label: 'About Us', href: '/about' },
  ]);
  assert.deepEqual(resolveRouteBreadcrumbs('/privacy-policy'), [
    { label: 'Home', href: '/' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
  ]);

  // Nested vertical service page
  assert.deepEqual(resolveRouteBreadcrumbs('/services/ngo-growth'), [
    { label: 'Home', href: '/' },
    { label: 'Our Services', href: '/services' },
    { label: 'NGO Growth', href: '/services/ngo-growth' },
  ]);

  // Live blog article resolves title from blogPosts
  const firstPost = INITIAL_BLOG_POSTS.find((p) => p.published)!;
  assert.deepEqual(
    resolveRouteBreadcrumbs(`/blog/${firstPost.slug}`, {
      blogPosts: INITIAL_BLOG_POSTS,
    }),
    [
      { label: 'Home', href: '/' },
      { label: 'News & Blog', href: '/blog' },
      { label: firstPost.title, href: `/blog/${firstPost.slug}` },
    ]
  );

  // Unknown route produces clean 404 trail without crashing
  assert.deepEqual(resolveRouteBreadcrumbs('/unknown-route', { isNotFound: true }), [
    { label: 'Home', href: '/' },
    { label: 'Page Not Found', href: '/unknown-route' },
  ]);
  assert.equal(humanizePathSegment('ngo-csr-advisory'), 'NGO CSR Advisory');
});

test('TableOfContents utilities slugify headings, deduplicate IDs, extract h2/h3 nodes, and compute active scroll-spy section', async () => {
  const {
    areTocHeadingsEqual,
    buildUniqueHeadingId,
    computeActiveHeadingId,
    extractHeadingsFromContainer,
    slugifyHeadingText,
  } = await import('./tableOfContents');

  // Slugification handles punctuation, ampersands, diacritics, and empty fallback
  assert.equal(
    slugifyHeadingText('1. CSR-1, 12A & 80G Readiness Checklist'),
    '1-csr-1-12a-and-80g-readiness-checklist'
  );
  assert.equal(slugifyHeadingText('   !!!   '), 'section');

  // Deterministic deduplication & preservation of valid existing IDs
  const usedIds = new Set<string>();
  assert.equal(buildUniqueHeadingId('Overview', usedIds), 'overview');
  assert.equal(buildUniqueHeadingId('Overview', usedIds), 'overview-2');
  assert.equal(buildUniqueHeadingId('Overview', usedIds), 'overview-3');
  assert.equal(
    buildUniqueHeadingId('Partner Desk', usedIds, 'csr-donor-desk'),
    'csr-donor-desk'
  );
  // Duplicate existing ID falls back to unique slug
  assert.equal(
    buildUniqueHeadingId('Partner Desk', usedIds, 'csr-donor-desk'),
    'partner-desk'
  );

  // Mock DOM container verifies h2/h3 scanning, ID assignment, and exclusion rules
  type MockHeading = {
    tagName: string;
    id: string;
    textContent: string;
    ignored?: boolean;
    matches(selector: string): boolean;
  };
  const mockNodes: MockHeading[] = [
    {
      tagName: 'H2',
      id: '',
      textContent: '  Practice Overview  ',
      matches: () => false,
    },
    {
      tagName: 'H3',
      id: '',
      textContent: 'Core Engagement Pillars',
      matches: () => false,
    },
    {
      tagName: 'H3',
      id: '',
      textContent: 'Ignored CTA Heading',
      ignored: true,
      matches: () => true,
    },
    {
      tagName: 'H2',
      id: 'vertical-faqs',
      textContent: 'Frequently Asked Questions',
      matches: () => false,
    },
    {
      tagName: 'H3',
      id: '',
      textContent: 'Core Engagement Pillars',
      matches: () => false,
    },
  ];
  const mockContainer = {
    querySelectorAll() {
      return mockNodes;
    },
  } as unknown as ParentNode;

  const extracted = extractHeadingsFromContainer(mockContainer);
  assert.deepEqual(extracted, [
    { id: 'practice-overview', text: 'Practice Overview', level: 2 },
    { id: 'core-engagement-pillars', text: 'Core Engagement Pillars', level: 3 },
    { id: 'vertical-faqs', text: 'Frequently Asked Questions', level: 2 },
    { id: 'core-engagement-pillars-2', text: 'Core Engagement Pillars', level: 3 },
  ]);
  assert.equal(mockNodes[0].id, 'practice-overview');
  assert.equal(mockNodes[4].id, 'core-engagement-pillars-2');
  assert.equal(areTocHeadingsEqual(extracted, [...extracted]), true);
  assert.equal(areTocHeadingsEqual(extracted, extracted.slice(0, 2)), false);

  // Scroll-spy selects the active section across top, mid-scroll, and bottom states
  const positions = [
    { id: 'sec-1', top: 240 },
    { id: 'sec-2', top: 680 },
    { id: 'sec-3', top: 1200 },
  ];
  assert.equal(computeActiveHeadingId(positions, 128, false), 'sec-1');
  assert.equal(
    computeActiveHeadingId(
      [
        { id: 'sec-1', top: -220 },
        { id: 'sec-2', top: 90 },
        { id: 'sec-3', top: 540 },
      ],
      128,
      false
    ),
    'sec-2'
  );
  assert.equal(
    computeActiveHeadingId(
      [
        { id: 'sec-1', top: -700 },
        { id: 'sec-2', top: -180 },
        { id: 'sec-3', top: 320 },
      ],
      128,
      true
    ),
    'sec-3'
  );
  assert.equal(computeActiveHeadingId([], 128, false), null);
});

test('readTime utilities strip formatting, count English/Hindi words, and compute 200 WPM estimates for blog and service pages', async () => {
  const {
    DEFAULT_WORDS_PER_MINUTE,
    countWords,
    estimateBlogPostReadTime,
    estimateReadTime,
    estimateVerticalPageReadTime,
    stripFormattingSyntax,
  } = await import('./readTime');
  const { INITIAL_BLOG_POSTS, INITIAL_SERVICES, VERTICAL_LIST } = await import(
    '../data/catalog'
  );
  const { INITIAL_FAQS } = await import('../data/faqs');

  assert.equal(DEFAULT_WORDS_PER_MINUTE, 200);
  assert.equal(
    stripFormattingSyntax('## **CSR-1** & [Guide](https://tiyaso.com) <br/> Ready'),
    'CSR-1 & Guide Ready'
  );

  // Counts words accurately while ignoring standalone punctuation
  assert.equal(countWords('One — two · three!'), 3);
  assert.equal(countWords('बिजनेस ग्रोथ कंसल्टिंग India 2026'), 5);
  assert.equal(countWords(['', null, undefined, '  ']), 0);

  // 200 WPM ceiling math & minimum 1 min read floor
  const exact400 = estimateReadTime(Array(400).fill('advisory').join(' '));
  assert.equal(exact400.wordCount, 400);
  assert.equal(exact400.minutes, 2);
  assert.equal(exact400.label, '2 min read');

  const partial401 = estimateReadTime(Array(401).fill('advisory').join(' '));
  assert.equal(partial401.minutes, 3);
  assert.equal(partial401.label, '3 min read');

  const emptyFloor = estimateReadTime('');
  assert.equal(emptyFloor.wordCount, 0);
  assert.equal(emptyFloor.minutes, 1);
  assert.equal(emptyFloor.label, '1 min read');

  // Every published blog guide produces positive word count & read time
  for (const post of INITIAL_BLOG_POSTS.filter((p) => p.published)) {
    const est = estimateBlogPostReadTime(post);
    assert.ok(est.wordCount > 100, `Expected >100 words for blog "${post.slug}"`);
    assert.equal(est.minutes, Math.max(1, Math.ceil(est.wordCount / 200)));
  }

  // Every service vertical page produces positive word count & read time from live services + FAQs
  for (const vertical of VERTICAL_LIST) {
    const vServices = INITIAL_SERVICES.filter(
      (s) => s.vertical === vertical.slug && s.active
    );
    const vFaqs = INITIAL_FAQS.filter(
      (f) => f.vertical === vertical.slug && f.active
    );
    const est = estimateVerticalPageReadTime(vertical, vServices, vFaqs);
    assert.ok(
      est.wordCount > 200,
      `Expected >200 words for service vertical "${vertical.slug}"`
    );
    assert.equal(est.minutes, Math.max(1, Math.ceil(est.wordCount / 200)));
  }
});

test('SearchModal GTM dataLayer logging normalizes search terms, tracks zero-result queries, and logs result selections', async () => {
  const {
    MAX_SEARCH_TERM_LENGTH,
    normalizeSearchTermForAnalytics,
    pushSearchResultSelectEvent,
    pushSearchTermEvent,
  } = await import('./analytics');

  // Rejects empty or single-character noise; strips control chars & caps length
  assert.equal(normalizeSearchTermForAnalytics(''), '');
  assert.equal(normalizeSearchTermForAnalytics('   a  '), '');
  assert.equal(
    normalizeSearchTermForAnalytics('  CSR\n\t Funding  '),
    'CSR Funding'
  );
  assert.equal(
    normalizeSearchTermForAnalytics('x'.repeat(200)).length,
    MAX_SEARCH_TERM_LENGTH
  );

  const mockLayer: Record<string, unknown>[] = [];

  // Too-short query is silently ignored
  assert.equal(
    pushSearchTermEvent(
      { searchTerm: 'c', resultsCount: 5, source: 'typed' },
      mockLayer
    ),
    false
  );
  assert.equal(mockLayer.length, 0);

  // Valid search pushes structured GA4-compatible `search` payload
  assert.equal(
    pushSearchTermEvent(
      {
        searchTerm: '  12A Registration ',
        resultsCount: 4,
        source: 'quick_query',
        pagePath: '/services/ngo-growth',
        resultBreakdown: { services: 3, pages: 0, articles: 1 },
      },
      mockLayer
    ),
    true
  );
  assert.equal(mockLayer.length, 1);
  assert.equal(mockLayer[0].event, 'search');
  assert.equal(mockLayer[0].search_term, '12A Registration');
  assert.equal(mockLayer[0].search_term_normalized, '12a registration');
  assert.equal(mockLayer[0].search_results_count, 4);
  assert.equal(mockLayer[0].has_results, true);
  assert.equal(mockLayer[0].search_source, 'quick_query');
  assert.equal(mockLayer[0].search_location, 'search_modal');
  assert.equal(mockLayer[0].results_services_count, 3);
  assert.equal(mockLayer[0].results_articles_count, 1);

  // Zero-result documentation query records has_results: false
  assert.equal(
    pushSearchTermEvent(
      {
        searchTerm: 'FCRA Renewal Checklist',
        resultsCount: 0,
        source: 'typed',
        pagePath: '/blog',
      },
      mockLayer
    ),
    true
  );
  assert.equal(mockLayer[1].has_results, false);
  assert.equal(mockLayer[1].search_results_count, 0);

  // Clicking a result logs `site_search_select` tied to the query
  assert.equal(
    pushSearchResultSelectEvent(
      {
        searchTerm: '12A Registration',
        resultType: 'service',
        resultTitle: '12A & 80G Tax Exemption Registration',
        resultRoute: '/services/ngo-growth',
        resultVertical: 'ngo-growth',
        action: 'book',
        position: 1,
        pagePath: '/services',
      },
      mockLayer
    ),
    true
  );
  assert.equal(mockLayer.length, 3);
  assert.equal(mockLayer[2].event, 'site_search_select');
  assert.equal(mockLayer[2].search_term, '12A Registration');
  assert.equal(mockLayer[2].selected_result_type, 'service');
  assert.equal(mockLayer[2].selected_action, 'book');
  assert.equal(mockLayer[2].selected_result_position, 1);
});

test('Theme reveal transition geometry calculates corner-reaching radii and clamps origins safely', async () => {
  const { computeThemeRevealGeometry, resolveThemeTransitionOrigin } =
    await import('./theme');

  // Corner origin computes exact diagonal hypotenuse
  const corner = computeThemeRevealGeometry(
    { x: 0, y: 0 },
    { width: 300, height: 400 }
  );
  assert.deepEqual(corner, { x: 0, y: 0, endRadius: 500 });

  // Center origin produces symmetric half-diagonal radius
  const center = computeThemeRevealGeometry(
    { x: 150, y: 200 },
    { width: 300, height: 400 }
  );
  assert.deepEqual(center, { x: 150, y: 200, endRadius: 250 });

  // Out-of-bounds origin is safely clamped to viewport edges
  const clamped = computeThemeRevealGeometry(
    { x: 2000, y: -50 },
    { width: 1200, height: 800 }
  );
  assert.equal(clamped.x, 1200);
  assert.equal(clamped.y, 0);
  assert.equal(clamped.endRadius, Math.ceil(Math.hypot(1200, 800)));

  // Explicit coordinates resolve cleanly; null returns null
  assert.deepEqual(resolveThemeTransitionOrigin({ x: 420, y: 36 }), {
    x: 420,
    y: 36,
  });
  assert.equal(resolveThemeTransitionOrigin(null), null);
});

test('HeroImageLoader selects high-resolution desktop preloads, scales mobile hero variants, respects Save-Data, and syncs head preload link', async () => {
  const {
    classifyHeroViewportTier,
    resolveHeroPreloadStrategy,
    syncHeroPreloadLink,
  } = await import('./heroImageLoader');

  const heroSrc = '/src/assets/images/hero_business_growth_1795683093712.jpg';

  // Viewport tier breakpoints
  assert.equal(classifyHeroViewportTier(375), 'mobile');
  assert.equal(classifyHeroViewportTier(768), 'tablet');
  assert.equal(classifyHeroViewportTier(1440), 'desktop');

  // Desktop gets highest-res 1376w WebP at highest priority + sync decoding
  const desktop = resolveHeroPreloadStrategy(heroSrc, {
    viewportWidth: 1440,
    devicePixelRatio: 2,
  });
  assert.ok(desktop);
  assert.equal(desktop.tier, 'desktop');
  assert.equal(desktop.selectedWidth, 1376);
  assert.ok(desktop.href.endsWith('-1376w.webp'));
  assert.equal(desktop.fetchPriority, 'high');
  assert.equal(desktop.decoding, 'sync');
  assert.equal(desktop.media, '(min-width: 1024px)');

  // Mobile 1x scales down to 480w and never includes 1376w in scoped srcset
  const mobile1x = resolveHeroPreloadStrategy(heroSrc, {
    viewportWidth: 390,
    devicePixelRatio: 1,
  });
  assert.ok(mobile1x);
  assert.equal(mobile1x.tier, 'mobile');
  assert.equal(mobile1x.selectedWidth, 480);
  assert.ok(mobile1x.href.endsWith('-480w.webp'));
  assert.equal(mobile1x.decoding, 'async');
  assert.ok(!mobile1x.imageSrcSet?.includes('1376w'));

  // Mobile Retina (2x/3x) caps at 880w instead of fetching the 1376w desktop file
  const mobileRetina = resolveHeroPreloadStrategy(heroSrc, {
    viewportWidth: 390,
    devicePixelRatio: 3,
  });
  assert.ok(mobileRetina);
  assert.equal(mobileRetina.selectedWidth, 880);
  assert.ok(mobileRetina.href.endsWith('-880w.webp'));
  assert.ok(!mobileRetina.imageSrcSet?.includes('1376w'));

  // Save-Data / 2G downscales desktop and relaxes fetchPriority
  const desktopSaveData = resolveHeroPreloadStrategy(heroSrc, {
    viewportWidth: 1440,
    saveData: true,
  });
  assert.ok(desktopSaveData);
  assert.equal(desktopSaveData.dataSaverConstrained, true);
  assert.equal(desktopSaveData.selectedWidth, 880);
  assert.equal(desktopSaveData.fetchPriority, 'auto');

  // syncHeroPreloadLink creates, updates, and removes <link rel="preload" as="image"> cleanly
  const attrs = new Map<string, string>();
  let removed = false;
  let storedLink: unknown = null;
  const mockDoc = {
    head: {
      appendChild(node: unknown) {
        storedLink = node;
      },
    },
    getElementById() {
      return storedLink;
    },
    createElement() {
      return {
        id: '',
        setAttribute(k: string, v: string) {
          attrs.set(k, v);
        },
        removeAttribute(k: string) {
          attrs.delete(k);
        },
        remove() {
          removed = true;
          storedLink = null;
        },
      };
    },
  } as unknown as Document;

  syncHeroPreloadLink(desktop, 'test-hero-preload', mockDoc);
  assert.equal(attrs.get('rel'), 'preload');
  assert.equal(attrs.get('as'), 'image');
  assert.equal(attrs.get('fetchpriority'), 'high');
  assert.equal(attrs.get('href'), desktop.href);

  syncHeroPreloadLink(null, 'test-hero-preload', mockDoc);
  assert.equal(removed, true);
});

test('Automated Web Vitals performance logger rates LCP/FID timings, sanitizes URLs, and pushes events to GTM dataLayer', async () => {
  const {
    classifyWebVitalRating,
    computeFidFromEntry,
    computeLcpFromEntry,
    createWebVitalId,
    pushWebVitalToDataLayer,
    sanitizeResourcePath,
  } = await import('./webVitals');

  // Official Google Core Web Vitals thresholds
  assert.equal(classifyWebVitalRating('LCP', 1850), 'good');
  assert.equal(classifyWebVitalRating('LCP', 3200), 'needs-improvement');
  assert.equal(classifyWebVitalRating('LCP', 4500), 'poor');
  assert.equal(classifyWebVitalRating('FID', 45), 'good');
  assert.equal(classifyWebVitalRating('FID', 180), 'needs-improvement');
  assert.equal(classifyWebVitalRating('FID', 420), 'poor');

  // Metric extraction helpers
  assert.equal(computeLcpFromEntry({ startTime: 1624.7 }), 1625);
  assert.equal(computeLcpFromEntry({ renderTime: 2100.2, startTime: 0 }), 2100);
  assert.equal(computeLcpFromEntry({ startTime: -10 }), null);

  assert.equal(
    computeFidFromEntry({ startTime: 500.25, processingStart: 518.6 }),
    18.35
  );
  assert.equal(
    computeFidFromEntry({ startTime: 600, processingStart: 590 }),
    null
  );

  // Privacy-safe resource path sanitization
  assert.equal(
    sanitizeResourcePath(
      'https://tiyaso.com/src/assets/images/hero-1376w.webp?token=secret#hash'
    ),
    '/src/assets/images/hero-1376w.webp'
  );
  assert.equal(sanitizeResourcePath('data:image/png;base64,abc'), undefined);

  // GTM dataLayer dispatch for LCP and FID
  const mockLayer: Record<string, unknown>[] = [];
  const lcpPushed = pushWebVitalToDataLayer(
    {
      name: 'LCP',
      value: 1740,
      rating: 'good',
      id: createWebVitalId('LCP'),
      pagePath: '/services/business-growth',
      viewportTier: 'desktop',
      navigationType: 'navigate',
      target: 'img',
      resourceUrl: '/src/assets/images/hero-1376w.webp',
    },
    { gtm_container_id: 'GTM-TEST123' },
    mockLayer
  );
  assert.equal(lcpPushed, true);

  const fidPushed = pushWebVitalToDataLayer(
    {
      name: 'FID',
      value: 24.5,
      rating: 'good',
      id: createWebVitalId('FID'),
      pagePath: '/services/business-growth',
      viewportTier: 'desktop',
      target: 'pointerdown',
    },
    {},
    mockLayer
  );
  assert.equal(fidPushed, true);
  assert.equal(mockLayer.length, 2);

  assert.equal(mockLayer[0].event, 'web_vital');
  assert.equal(mockLayer[0].metric_name, 'LCP');
  assert.equal(mockLayer[0].metric_value, 1740);
  assert.equal(mockLayer[0].metric_rating, 'good');
  assert.equal(mockLayer[0].metric_unit, 'ms');
  assert.equal(mockLayer[0].gtm_container_id, 'GTM-TEST123');

  assert.equal(mockLayer[1].event, 'web_vital');
  assert.equal(mockLayer[1].metric_name, 'FID');
  assert.equal(mockLayer[1].metric_value, 24.5);
  assert.equal(mockLayer[1].metric_target, 'pointerdown');

  // Negative/NaN timings are safely rejected
  assert.equal(
    pushWebVitalToDataLayer(
      {
        name: 'FID',
        value: Number.NaN,
        rating: 'poor',
        id: 'invalid',
        pagePath: '/',
      },
      {},
      mockLayer
    ),
    false
  );
});

test('Zero-trust admin access allows only nts2tech@gmail.com and active allowlisted emails', () => {
  assert.equal(OWNER_SUPER_ADMIN_EMAIL, 'nts2tech@gmail.com');
  assert.equal(isOwnerSuperAdminEmail('NTS2TECH@GMAIL.COM '), true);
  assert.equal(isOwnerSuperAdminEmail('stranger@gmail.com'), false);

  // Deterministic Firestore document ID matches firestore.rules email.lower().replace('[^a-z0-9]', '_')
  const docId = emailToAccessDocId(' Manager.One+ops@Tiyaso.COM ');
  assert.equal(docId, 'manager_one_ops_tiyaso_com');
  assert.match(docId, /^[a-z0-9_]+$/);

  // Permanent Owner Super Admin passes when email is verified
  const ownerOk = evaluateAdminLoginAccess({
    email: 'NTS2TECH@gmail.com',
    emailVerified: true,
    accessRecord: null,
  });
  assert.equal(ownerOk.allowed, true);
  assert.equal(ownerOk.role, 'super_admin');
  assert.equal(ownerOk.isOwner, true);

  // Even Owner is blocked if Google email is unverified
  const ownerUnverified = evaluateAdminLoginAccess({
    email: 'nts2tech@gmail.com',
    emailVerified: false,
    accessRecord: null,
  });
  assert.equal(ownerUnverified.allowed, false);
  assert.equal(ownerUnverified.role, null);

  // Random unauthorized Google account is strictly rejected
  const randomUser = evaluateAdminLoginAccess({
    email: 'random.person@gmail.com',
    emailVerified: true,
    accessRecord: null,
  });
  assert.equal(randomUser.allowed, false);
  assert.equal(randomUser.role, null);
  assert.match(randomUser.reason ?? '', /Access Denied/i);

  // Allowlisted active email is permitted with its exact role (never escalated)
  const allowlistedActive = evaluateAdminLoginAccess({
    email: 'ops.lead@tiyaso.com',
    emailVerified: true,
    accessRecord: {
      id: emailToAccessDocId('ops.lead@tiyaso.com'),
      email: 'ops.lead@tiyaso.com',
      name: 'Ops Lead',
      role: 'operations_manager',
      status: 'active',
    },
  });
  assert.equal(allowlistedActive.allowed, true);
  assert.equal(allowlistedActive.role, 'operations_manager');
  assert.equal(allowlistedActive.isOwner, false);

  // Allowlisted email with invalid role falls back to least privilege (compliance_auditor), NEVER super_admin
  const invalidRoleRecord = evaluateAdminLoginAccess({
    email: 'auditor@tiyaso.com',
    emailVerified: true,
    accessRecord: {
      id: emailToAccessDocId('auditor@tiyaso.com'),
      email: 'auditor@tiyaso.com',
      name: 'Auditor',
      role: 'invalid_role' as never,
      status: 'active',
    },
  });
  assert.equal(invalidRoleRecord.allowed, true);
  assert.equal(invalidRoleRecord.role, 'compliance_auditor');

  // Suspended email is blocked
  const suspendedUser = evaluateAdminLoginAccess({
    email: 'ops.lead@tiyaso.com',
    emailVerified: true,
    accessRecord: {
      id: emailToAccessDocId('ops.lead@tiyaso.com'),
      email: 'ops.lead@tiyaso.com',
      name: 'Ops Lead',
      role: 'operations_manager',
      status: 'suspended',
    },
  });
  assert.equal(suspendedUser.allowed, false);
  assert.match(suspendedUser.reason ?? '', /Access Suspended/i);

  // Mismatched email in access record cannot spoof another account
  const spoofAttempt = evaluateAdminLoginAccess({
    email: 'attacker@gmail.com',
    emailVerified: true,
    accessRecord: {
      id: emailToAccessDocId('ops.lead@tiyaso.com'),
      email: 'ops.lead@tiyaso.com',
      name: 'Ops Lead',
      role: 'super_admin',
      status: 'active',
    },
  });
  assert.equal(spoofAttempt.allowed, false);

  // Roster merge pins nts2tech@gmail.com first as active super_admin and merges allowlist records
  const merged = mergeAuthorizedTeamRoster({
    accessRecords: [
      {
        id: emailToAccessDocId('editor@tiyaso.com'),
        email: 'editor@tiyaso.com',
        name: 'Editorial Lead',
        role: 'content_editor',
        status: 'active',
        grantedBy: OWNER_SUPER_ADMIN_EMAIL,
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
      {
        // Even if someone tried to override owner in accessRecords, owner stays super_admin & active
        id: emailToAccessDocId(OWNER_SUPER_ADMIN_EMAIL),
        email: OWNER_SUPER_ADMIN_EMAIL,
        name: 'Tampered',
        role: 'compliance_auditor',
        status: 'suspended',
        grantedBy: 'someone@else.com',
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-01T00:00:00.000Z',
      },
    ],
    teamMetadata: [],
    fallbackDate: '2026-01-01T00:00:00.000Z',
  });
  assert.equal(merged.length, 2);
  assert.equal(merged[0].email, OWNER_SUPER_ADMIN_EMAIL);
  assert.equal(merged[0].role, 'super_admin');
  assert.equal(merged[0].status, 'active');
  assert.equal(merged[1].email, 'editor@tiyaso.com');
  assert.equal(merged[1].role, 'content_editor');
  assert.equal(merged[1].status, 'active');
});

test('Server-side SEO HTML injection, canonical normalization, true 404s, and /llms.txt AI indexing work end-to-end', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    buildLlmsFullTxt,
    buildLlmsTxt,
    renderSeoHtmlDocument,
    resolveServerCanonicalUrl,
  } = await import('./serverSeo');
  const { resolveCanonicalBaseUrl } = await import('./seo');
  const { generateRobotsTxt, ROBOTS_CONFIG } = await import('../../robots.config');

  // 1. Canonical www / http normalization prevents duplicate indexing
  assert.equal(resolveCanonicalBaseUrl('https://www.tiyaso.com/'), 'https://tiyaso.com');
  assert.equal(resolveCanonicalBaseUrl('http://tiyaso.com'), 'https://tiyaso.com');
  assert.equal(resolveServerCanonicalUrl('https://www.tiyaso.com'), 'https://tiyaso.com');

  const templateHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');

  // 2. Homepage SSR SEO head + zero-JS crawlable content
  const home = renderSeoHtmlDocument(templateHtml, '/');
  assert.equal(home.statusCode, 200);
  assert.equal(home.canonicalUrl, 'https://tiyaso.com/');
  assert.ok(home.title.length >= 30 && home.title.length <= 60, `Homepage title length ${home.title.length}`);
  assert.ok(home.html.includes('<link rel="canonical" href="https://tiyaso.com/" />'));
  assert.ok(home.html.includes('hreflang="en-IN"'));
  assert.ok(home.html.includes('href="https://tiyaso.com/llms.txt"'));
  assert.ok(home.html.includes('property="og:image" content="https://tiyaso.com/'));
  assert.ok(home.html.includes('max-image-preview:large'));
  assert.ok(home.html.includes('hasOfferCatalog'));
  assert.ok(home.html.includes('data-ssr-fallback="tiyaso-seo"'));
  assert.ok(home.html.includes('NGO Growth'));

  // 3. Inner vertical route gets its own canonical, FAQPage JSON-LD, and zero-JS services HTML
  const ngo = renderSeoHtmlDocument(templateHtml, '/services/ngo-growth');
  assert.equal(ngo.statusCode, 200);
  assert.equal(ngo.canonicalUrl, 'https://tiyaso.com/services/ngo-growth');
  assert.notEqual(ngo.title, home.title);
  assert.ok(ngo.html.includes('<link rel="canonical" href="https://tiyaso.com/services/ngo-growth" />'));
  assert.ok(ngo.html.includes('"@type":"FAQPage"'));
  assert.ok(ngo.html.includes('"@type":"Service"'));
  assert.ok(ngo.html.includes('74 Core NGO Growth Services'));

  // 4. Blog post gets og:type="article", BlogPosting JSON-LD, and full article copy
  const blog = renderSeoHtmlDocument(templateHtml, '/blog/csr-1-12a-80g-readiness-checklist');
  assert.equal(blog.statusCode, 200);
  assert.ok(blog.html.includes('property="og:type" content="article"'));
  assert.ok(blog.html.includes('"@type":"BlogPosting"'));
  assert.ok(blog.html.includes('<article>'));

  // 5. Admin route enforces noindex, nofollow in both HTML and X-Robots-Tag
  const admin = renderSeoHtmlDocument(templateHtml, '/admin');
  assert.equal(admin.statusCode, 200);
  assert.equal(admin.xRobotsTag, 'noindex, nofollow');
  assert.ok(admin.html.includes('name="robots" content="noindex, nofollow"'));

  // 6. Unknown route returns true HTTP 404 (prevents Google Soft 404 penalties)
  const notFound = renderSeoHtmlDocument(templateHtml, '/non-existent-route-xyz');
  assert.equal(notFound.statusCode, 404);
  assert.equal(notFound.xRobotsTag, 'noindex, follow');

  // 7. /llms.txt and /llms-full.txt expose all 4 verticals, services, FAQs & blog links
  const llms = buildLlmsTxt('https://tiyaso.com');
  assert.ok(llms.includes('# TiyaSo Advisory Consultation'));
  assert.ok(llms.includes('https://tiyaso.com/services/ngo-growth'));
  assert.ok(llms.includes('https://tiyaso.com/services/business-growth'));
  assert.ok(llms.includes('https://tiyaso.com/services/play-school'));
  assert.ok(llms.includes('https://tiyaso.com/services/election-campaign'));
  assert.ok(llms.includes('https://tiyaso.com/llms-full.txt'));

  const llmsFull = buildLlmsFullTxt('https://tiyaso.com');
  assert.ok(llmsFull.length > llms.length * 4);
  assert.ok(llmsFull.includes('Frequently Asked Questions'));
  assert.ok(llmsFull.includes('Published Advisory Articles'));

  // 8. robots.txt explicitly permits Googlebot, Bingbot & all major AI answer engines
  const robotsTxt = generateRobotsTxt(ROBOTS_CONFIG);
  for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
    assert.ok(robotsTxt.includes(`User-agent: ${bot}`), `Missing ${bot} in robots.txt`);
  }
  assert.ok(robotsTxt.includes('https://tiyaso.com/llms.txt'));
});

test('Expanded service catalog has zero duplicate titles, zero prices/fees, and includes all new tax/MCA/ISO/license verticals', async () => {
  const { INITIAL_SERVICES } = await import('../data/catalog');

  const businessServices = INITIAL_SERVICES.filter((s) => s.vertical === 'business-growth');
  const ngoServices = INITIAL_SERVICES.filter((s) => s.vertical === 'ngo-growth');
  assert.equal(businessServices.length, 115);
  assert.equal(ngoServices.length, 74);
  assert.equal(INITIAL_SERVICES.length, 271);

  // Zero duplicate IDs and zero duplicate titles within the same vertical
  const seenIds = new Set<string>();
  const seenVerticalTitles = new Set<string>();
  const forbiddenPricePattern = /(?:₹|\bRs\.?\b|\bINR\b|without commission|with commission|excluding govt|gov\.?\s*fee)/i;

  for (const svc of INITIAL_SERVICES) {
    assert.ok(!seenIds.has(svc.id), `Duplicate service ID: ${svc.id}`);
    seenIds.add(svc.id);

    const key = `${svc.vertical}::${svc.title.trim().toLowerCase().replace(/\s+/g, ' ')}`;
    assert.ok(!seenVerticalTitles.has(key), `Duplicate service title in ${svc.vertical}: ${svc.title}`);
    seenVerticalTitles.add(key);

    assert.equal(
      forbiddenPricePattern.test(svc.title),
      false,
      `Price or commission artifact leaked into service title: ${svc.title}`
    );
    assert.equal(
      forbiddenPricePattern.test(svc.summary),
      false,
      `Price or commission artifact leaked into service summary: ${svc.summary}`
    );
  }

  // Verify key newly added compliance, tax, MCA, ISO & license services exist
  const titles = new Set(INITIAL_SERVICES.map((s) => s.title));
  for (const expected of [
    'GSTR-1 Monthly & IFF Return Filing',
    'GST Appeal Application (APL-01)',
    'ITR-1 Filing (Salaried & Other Income)',
    'ITR-7 Filing (Trust, Society & Section 8 NGO)',
    'One Person Company (OPC) Registration (Pan-India)',
    'Trademark Registration & Objection Reply',
    'FSSAI Registration, License, Modification & Annual Return',
    'GeM (Government e-Marketplace) Registration',
    'ONDC Seller Network Registration',
    'ISO 9001:2015 (QMS) Quality Management Certification',
    'ISO 27001 (ISMS) Information Security Certification',
    'CMA Report & DSCR Financial Analysis',
  ]) {
    assert.ok(titles.has(expected), `Expected newly added service missing: ${expected}`);
  }
});

test('Brand logo resolves transparent Navy/Gold on light surfaces, White/Yellow on dark surfaces, and preserves custom uploads', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    DEFAULT_LOGO_DARK_PATH,
    DEFAULT_LOGO_LIGHT_PATH,
    DEFAULT_LOGO_PATH,
  } = await import('../data/catalog');
  const { isDefaultBrandLogo, resolveBrandLogoSrc } = await import('./brandLogo');

  // Legacy and default logo paths all map cleanly to light/dark transparent variants
  for (const candidate of ['', undefined, DEFAULT_LOGO_PATH, DEFAULT_LOGO_LIGHT_PATH, DEFAULT_LOGO_DARK_PATH]) {
    assert.equal(isDefaultBrandLogo(candidate), true);
    assert.equal(resolveBrandLogoSrc(candidate, 'light'), DEFAULT_LOGO_LIGHT_PATH);
    assert.equal(resolveBrandLogoSrc(candidate, 'dark'), DEFAULT_LOGO_DARK_PATH);
  }

  // Custom uploaded admin logos are preserved untouched on both surfaces
  const customLogo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA';
  assert.equal(isDefaultBrandLogo(customLogo), false);
  assert.equal(resolveBrandLogoSrc(customLogo, 'light'), customLogo);
  assert.equal(resolveBrandLogoSrc(customLogo, 'dark'), customLogo);

  // Both transparent RGBA PNG assets exist in public/assets
  for (const assetPath of [DEFAULT_LOGO_LIGHT_PATH, DEFAULT_LOGO_DARK_PATH]) {
    const absPath = path.resolve(process.cwd(), 'public', assetPath.replace(/^\//, ''));
    const buf = fs.readFileSync(absPath);
    assert.equal(buf[25], 6, `${assetPath} must be RGBA transparent PNG (colorType 6)`);
  }
});

test('Google tag GTM-WCS76FXV is placed immediately after <head> exactly once across all pages', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { DEFAULT_GTM_CONTAINER_ID, isValidGtmContainerId } = await import('./analytics');
  const { renderSeoHtmlDocument } = await import('./serverSeo');

  assert.equal(DEFAULT_GTM_CONTAINER_ID, 'GTM-WCS76FXV');
  assert.equal(isValidGtmContainerId(DEFAULT_GTM_CONTAINER_ID), true);

  const templateHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');

  // Verify the Google tag appears immediately after <head>
  assert.match(
    templateHtml,
    /<head>\s*<script async src="https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=GTM-WCS76FXV"><\/script>\s*<script>\s*window\.dataLayer = window\.dataLayer \|\| \[\];\s*function gtag\(\)\{dataLayer\.push\(arguments\);\}\s*gtag\('js', new Date\(\)\);\s*<\/script>/
  );

  // Verify strictly one Google tag exists on index.html and every SSR route
  for (const route of ['/', '/services/ngo-growth', '/contact', '/blog']) {
    const rendered = renderSeoHtmlDocument(templateHtml, route);
    const matches = rendered.html.match(/googletagmanager\.com\/(?:gtm|gtag)\.js/g) ?? [];
    assert.equal(matches.length, 1, `Expected exactly 1 Google tag on ${route}, found ${matches.length}`);
  }
});

test('Advanced SEO, AI Search & White-Hat Backlink infrastructure (E-E-A-T, HowTo, Speakable, RSS 2.0, IndexNow, Citations & UTM)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    buildCitationSnippets,
    buildIndexNowPayload,
    buildOfficialNapProfile,
    buildUtmBacklinkUrl,
    HIGH_AUTHORITY_BACKLINK_DIRECTORY,
    INDEXNOW_DEFAULT_KEY,
    TIYASO_CIN,
    TIYASO_DIRECTOR_NAME,
  } = await import('./backlinkSeo');
  const { buildStructuredDataGraph } = await import('./seo');
  const { buildLlmsTxt, buildRssFeedXml, renderSeoHtmlDocument } = await import('./serverSeo');
  const { generateSitemapXml } = await import('../../sitemap.config');
  const {
    DEFAULT_SITE_CONFIG,
    INITIAL_BLOG_POSTS,
    INITIAL_SERVICES,
  } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  // 1. IndexNow payload validates host, deduplicates URLs, and rejects foreign domains
  const indexNow = buildIndexNowPayload(
    'https://tiyaso.com',
    [
      '/',
      '/services/ngo-growth',
      'https://tiyaso.com/services/ngo-growth',
      'https://evil.example.com/spam',
    ],
    INDEXNOW_DEFAULT_KEY
  );
  assert.equal(indexNow.host, 'tiyaso.com');
  assert.equal(indexNow.keyLocation, `https://tiyaso.com/${INDEXNOW_DEFAULT_KEY}.txt`);
  assert.deepEqual(indexNow.urlList, [
    'https://tiyaso.com/',
    'https://tiyaso.com/services/ngo-growth',
  ]);

  // 2. Editorial Citation & Share snippets
  const snippets = buildCitationSnippets({
    title: 'NGO Registration Guide in India',
    url: 'https://tiyaso.com/blog/ngo-registration-india-trust-society-section-8-guide',
    author: TIYASO_DIRECTOR_NAME,
    publishedYear: 2026,
  });
  assert.ok(snippets.htmlLink.includes('href="https://tiyaso.com/blog/ngo-registration-india-trust-society-section-8-guide"'));
  assert.ok(snippets.markdownLink.startsWith('[NGO Registration Guide in India'));
  assert.ok(snippets.plainReference.includes(TIYASO_DIRECTOR_NAME));
  assert.ok(snippets.linkedinShareUrl.includes('linkedin.com/sharing'));

  // 3. UTM Backlink URL sanitizer
  const utmUrl = buildUtmBacklinkUrl({
    targetUrl: 'https://tiyaso.com/services/ngo-growth',
    source: 'IndiaMART Listing',
    medium: 'Directory',
    campaign: 'Q2 Authority 2026',
  });
  assert.equal(
    utmUrl,
    'https://tiyaso.com/services/ngo-growth?utm_source=indiamart-listing&utm_medium=directory&utm_campaign=q2-authority-2026'
  );

  // 4. Official NAP + CIN entity profile & directory list
  const nap = buildOfficialNapProfile(DEFAULT_SITE_CONFIG, 'https://tiyaso.com');
  assert.ok(nap.includes(TIYASO_CIN));
  assert.ok(nap.includes(TIYASO_DIRECTOR_NAME));
  assert.ok(nap.includes('https://tiyaso.com/rss.xml'));
  assert.ok(HIGH_AUTHORITY_BACKLINK_DIRECTORY.length >= 10);

  // 5. RSS 2.0 Syndication Feed includes new high-intent playbooks & Atom self link
  const rss = buildRssFeedXml('https://tiyaso.com');
  assert.ok(rss.includes('<rss version="2.0"'));
  assert.ok(rss.includes('href="https://tiyaso.com/rss.xml" rel="self"'));
  assert.ok(rss.includes('gst-itr-mca-compliance-calendar-indian-startups-msmes-2026'));
  assert.ok(rss.includes('ngo-registration-india-trust-society-section-8-guide'));

  // 6. E-E-A-T JSON-LD includes Organization CIN identifier, Director Person node, HowTo & SpeakableSpecification
  const ngoGraph = buildStructuredDataGraph('/services/ngo-growth', {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    baseUrl: 'https://tiyaso.com',
  })['@graph'] as Array<Record<string, unknown>>;

  const orgNode = ngoGraph.find((n) => n['@id'] === 'https://tiyaso.com/#organization');
  const directorNode = ngoGraph.find((n) => n['@id'] === 'https://tiyaso.com/#director-sudama-ankit');
  const howToNode = ngoGraph.find((n) => n['@type'] === 'HowTo');
  const webPageNode = ngoGraph.find((n) => n['@type'] === 'WebPage');

  assert.ok(orgNode, 'Organization node must exist');
  assert.ok(JSON.stringify(orgNode).includes(TIYASO_CIN), 'Organization schema must carry CIN identifier');
  assert.ok(directorNode, 'Director Person node must exist for E-E-A-T');
  assert.equal(directorNode?.name, TIYASO_DIRECTOR_NAME);
  assert.ok(howToNode, 'NGO vertical must emit HowTo schema for rich snippets');
  assert.ok(webPageNode?.speakable, 'Vertical page must declare SpeakableSpecification');

  // 7. Sitemap, llms.txt, SSR RSS autodiscovery, and static /public files stay in sync
  const sitemapXml = generateSitemapXml({ siteUrl: 'https://tiyaso.com' });
  assert.ok(sitemapXml.includes('gst-itr-mca-compliance-calendar-indian-startups-msmes-2026'));
  assert.ok(sitemapXml.includes('ngo-registration-india-trust-society-section-8-guide'));

  const llmsTxt = buildLlmsTxt('https://tiyaso.com');
  assert.ok(llmsTxt.includes(TIYASO_CIN));
  assert.ok(llmsTxt.includes(TIYASO_DIRECTOR_NAME));
  assert.ok(llmsTxt.includes('https://tiyaso.com/rss.xml'));

  const templateHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const renderedAbout = renderSeoHtmlDocument(templateHtml, '/about');
  assert.ok(renderedAbout.html.includes('application/rss+xml'));
  assert.ok(renderedAbout.html.includes(TIYASO_CIN));

  for (const staticFile of [
    'public/sitemap.xml',
    'public/robots.txt',
    'public/rss.xml',
    'public/llms.txt',
    'public/llms-full.txt',
    `public/${INDEXNOW_DEFAULT_KEY}.txt`,
  ]) {
    assert.ok(
      fs.existsSync(path.resolve(process.cwd(), staticFile)),
      `Expected static SEO artifact missing: ${staticFile}`
    );
  }
});

test('WCAG 2.1 a11y utilities handle roving tabindex, combobox navigation, dialog focus traps, and clean landmark hierarchy', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    joinAriaDescribedBy,
    resolveFocusTrapIndex,
    resolveListboxActiveIndex,
    resolveRovingIndex,
  } = await import('./a11y');

  // 1. Horizontal roving tabindex wrapping + Home/End
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowRight', currentIndex: 0, count: 4 }),
    { handled: true, nextIndex: 1 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowRight', currentIndex: 3, count: 4 }),
    { handled: true, nextIndex: 0 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowLeft', currentIndex: 0, count: 4 }),
    { handled: true, nextIndex: 3 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'Home', currentIndex: 2, count: 4 }),
    { handled: true, nextIndex: 0 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'End', currentIndex: 0, count: 4 }),
    { handled: true, nextIndex: 3 }
  );
  // Vertical keys are ignored in horizontal orientation
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowDown', currentIndex: 1, count: 4, orientation: 'horizontal' }),
    { handled: false, nextIndex: 1 }
  );

  // 2. Vertical roving tabindex + non-loop clamping
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowDown', currentIndex: 2, count: 3, orientation: 'vertical' }),
    { handled: true, nextIndex: 0 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowDown', currentIndex: 2, count: 3, orientation: 'vertical', loop: false }),
    { handled: true, nextIndex: 2 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowUp', currentIndex: 0, count: 3, orientation: 'vertical' }),
    { handled: true, nextIndex: 2 }
  );
  assert.deepEqual(
    resolveRovingIndex({ key: 'ArrowDown', currentIndex: 0, count: 0, orientation: 'vertical' }),
    { handled: false, nextIndex: -1 }
  );

  // 3. Combobox / Search listbox navigation from -1 (input focused, no active option yet)
  assert.deepEqual(
    resolveListboxActiveIndex({ key: 'ArrowDown', activeIndex: -1, count: 5 }),
    { handled: true, nextIndex: 0 }
  );
  assert.deepEqual(
    resolveListboxActiveIndex({ key: 'ArrowUp', activeIndex: -1, count: 5 }),
    { handled: true, nextIndex: 4 }
  );
  assert.deepEqual(
    resolveListboxActiveIndex({ key: 'ArrowDown', activeIndex: 4, count: 5 }),
    { handled: true, nextIndex: 0 }
  );
  assert.deepEqual(
    resolveListboxActiveIndex({ key: 'End', activeIndex: 0, count: 5 }),
    { handled: true, nextIndex: 4 }
  );
  assert.deepEqual(
    resolveListboxActiveIndex({ key: 'Tab', activeIndex: 1, count: 5 }),
    { handled: false, nextIndex: 1 }
  );

  // 4. Dialog Focus Trap wrap behavior (SC 2.1.2)
  assert.equal(resolveFocusTrapIndex({ shiftKey: false, activeIndex: 3, count: 4 }), 0);
  assert.equal(resolveFocusTrapIndex({ shiftKey: false, activeIndex: 1, count: 4 }), null);
  assert.equal(resolveFocusTrapIndex({ shiftKey: false, activeIndex: -1, count: 4 }), 0);
  assert.equal(resolveFocusTrapIndex({ shiftKey: true, activeIndex: 0, count: 4 }), 3);
  assert.equal(resolveFocusTrapIndex({ shiftKey: true, activeIndex: 2, count: 4 }), null);
  assert.equal(resolveFocusTrapIndex({ shiftKey: true, activeIndex: -1, count: 4 }), 3);
  assert.equal(resolveFocusTrapIndex({ shiftKey: false, activeIndex: 0, count: 0 }), null);

  // 5. aria-describedby token builder
  assert.equal(joinAriaDescribedBy('err-1', false, undefined, '  hint-2 '), 'err-1 hint-2');
  assert.equal(joinAriaDescribedBy(null, '', undefined), undefined);

  // 6. Structural WCAG checks: Skip link + single <main> landmark (no nested <main> in AdminDashboardPage)
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
  const adminSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/AdminDashboardPage.tsx'),
    'utf-8'
  );
  assert.ok(appSource.includes('href="#main-content"'), 'App.tsx must provide a Skip to main content bypass link');
  assert.ok(appSource.includes('id="main-content"'), 'App.tsx must provide the #main-content landmark target');
  assert.ok(appSource.includes('aria-live="polite"'), 'App.tsx must announce SPA route transitions');
  assert.equal(
    /<main\b/.test(adminSource),
    false,
    'AdminDashboardPage.tsx must not render a nested <main> landmark'
  );
});

test('Google Search snippet, 4-services SiteNavigationElement schema, static #root fallback, favicons & Hostinger .htaccess are intact', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { buildPageSeoMeta, buildStructuredDataGraph } = await import('./seo');
  const { renderSeoHtmlDocument } = await import('./serverSeo');
  const { DEFAULT_SITE_CONFIG, INITIAL_BLOG_POSTS, INITIAL_SERVICES } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  const rootDir = process.cwd();
  const indexHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf-8');

  // 1. Homepage meta title & description list all 4 services within Google SERP length guidelines
  const homeMeta = buildPageSeoMeta('/', {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    baseUrl: 'https://tiyaso.com',
  });
  assert.ok(homeMeta.title.length >= 30 && homeMeta.title.length <= 60, `Title length ${homeMeta.title.length}`);
  assert.ok(homeMeta.description.length >= 120 && homeMeta.description.length <= 160, `Description length ${homeMeta.description.length}`);
  for (const serviceTerm of ['NGO Growth', 'Business Growth', 'Play School Setup', 'Election Campaign']) {
    assert.ok(homeMeta.description.includes(serviceTerm), `Homepage description missing "${serviceTerm}"`);
    assert.ok(indexHtml.includes(serviceTerm), `Static index.html missing "${serviceTerm}"`);
  }

  // 2. Static index.html includes crawlable 4-services HTML inside #root + SiteNavigationElement + OfferCatalog
  assert.ok(indexHtml.includes('<!--ssr-root-start-->'), 'index.html must include ssr-root-start marker');
  assert.ok(indexHtml.includes('<!--ssr-root-end-->'), 'index.html must include ssr-root-end marker');
  assert.ok(indexHtml.includes('href="/services/ngo-growth"'));
  assert.ok(indexHtml.includes('href="/services/business-growth"'));
  assert.ok(indexHtml.includes('href="/services/play-school"'));
  assert.ok(indexHtml.includes('href="/services/election-campaign"'));
  assert.ok(indexHtml.includes('"SiteNavigationElement"'));
  assert.ok(indexHtml.includes('"hasOfferCatalog"'));

  // 3. Homepage structured data graph emits 4 SiteNavigationElement nodes for Google sitelinks
  const graph = buildStructuredDataGraph('/', {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    baseUrl: 'https://tiyaso.com',
  })['@graph'] as Array<Record<string, unknown>>;
  const coreNav = graph.find((n) => n['@id'] === 'https://tiyaso.com/#core-services');
  assert.ok(coreNav, 'Homepage graph must emit #core-services ItemList');
  assert.equal(coreNav?.numberOfItems, 4);
  const navItems = (coreNav?.itemListElement as Array<Record<string, unknown>>) || [];
  assert.equal(navItems.length, 4);
  assert.deepEqual(
    navItems.map((i) => i.url),
    [
      'https://tiyaso.com/services/ngo-growth',
      'https://tiyaso.com/services/business-growth',
      'https://tiyaso.com/services/play-school',
      'https://tiyaso.com/services/election-campaign',
    ]
  );

  // 4. renderSeoHtmlDocument cleanly replaces pre-populated #root without duplicating markers or <main>
  const firstPass = renderSeoHtmlDocument(indexHtml, '/services/play-school');
  const secondPass = renderSeoHtmlDocument(firstPass.html, '/services/play-school');
  assert.equal((firstPass.html.match(/<!--ssr-root-start-->/g) ?? []).length, 1);
  assert.equal((secondPass.html.match(/<!--ssr-root-start-->/g) ?? []).length, 1);
  assert.equal((firstPass.html.match(/data-ssr-fallback="tiyaso-seo"/g) ?? []).length, 1);
  assert.ok(firstPass.html.includes('Play School Setup &amp; Development'));

  // 5. Google-compliant favicons exist and are linked in index.html
  assert.ok(indexHtml.includes('href="/favicon.ico"'));
  assert.ok(indexHtml.includes('href="/favicon-48x48.png"'));
  assert.ok(fs.existsSync(path.resolve(rootDir, 'public/favicon.ico')));
  assert.ok(fs.existsSync(path.resolve(rootDir, 'public/favicon-48x48.png')));

  // 6. Hostinger static hosting .htaccess exists with pre-render routing & indexable X-Robots-Tag
  const htaccess = fs.readFileSync(path.resolve(rootDir, 'public/.htaccess'), 'utf-8');
  assert.ok(htaccess.includes('RewriteRule ^(.*)$ /$1/index.html [L]'));
  assert.ok(htaccess.includes('X-Robots-Tag "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"'));
});

test('Firestore sanitizers, firebase-blueprint.json parity, and real-time admin-to-client sync guards are intact', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    SITE_CONFIG_ALLOWED_KEYS,
    SITE_CONFIG_MAX_LENGTHS,
    BLOG_POST_ALLOWED_KEYS,
    SERVICE_ITEM_ALLOWED_KEYS,
    FAQ_ITEM_ALLOWED_KEYS,
    mergeRemoteSiteConfig,
    sanitizeSiteConfigPayload,
    sanitizeBlogPostPayload,
    sanitizeServiceItemPayload,
    sanitizeFaqItemPayload,
    formatAdminFirestoreWriteError,
  } = await import('./firestoreSanitizers');
  const { DEFAULT_SITE_CONFIG, INITIAL_BLOG_POSTS, INITIAL_SERVICES } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');

  const rootDir = process.cwd();
  const blueprint = JSON.parse(
    fs.readFileSync(path.resolve(rootDir, 'firebase-blueprint.json'), 'utf-8')
  ) as { entities: Record<string, { properties: Record<string, unknown> }> };

  // 1. Blueprint entity property parity (1:1 match with sanitizer allowlists)
  assert.deepEqual(
    [...SITE_CONFIG_ALLOWED_KEYS].sort(),
    Object.keys(blueprint.entities.SiteConfig.properties).sort(),
    'SITE_CONFIG_ALLOWED_KEYS must match firebase-blueprint.json SiteConfig properties'
  );
  assert.deepEqual(
    [...BLOG_POST_ALLOWED_KEYS].sort(),
    Object.keys(blueprint.entities.BlogPost.properties).sort(),
    'BLOG_POST_ALLOWED_KEYS must match firebase-blueprint.json BlogPost properties'
  );
  assert.deepEqual(
    [...SERVICE_ITEM_ALLOWED_KEYS].sort(),
    Object.keys(blueprint.entities.ServiceItem.properties).sort(),
    'SERVICE_ITEM_ALLOWED_KEYS must match firebase-blueprint.json ServiceItem properties'
  );
  assert.deepEqual(
    [...FAQ_ITEM_ALLOWED_KEYS].sort(),
    Object.keys(blueprint.entities.FaqItem.properties).sort(),
    'FAQ_ITEM_ALLOWED_KEYS must match firebase-blueprint.json FaqItem properties'
  );

  // 2. sanitizeSiteConfigPayload strips unknown keys, clamps lengths, and enforces brandName >= 2
  const dirtyPatch = {
    id: 'wrong-id',
    brandName: 'A',
    headerCtaLabel: 'X'.repeat(SITE_CONFIG_MAX_LENGTHS.headerCtaLabel + 40),
    announcementText: 'Y'.repeat(SITE_CONFIG_MAX_LENGTHS.announcementText + 50),
    officeAddress: 'Corporate Chambers - Uttam Nagar, New Delhi - 110059',
    legacyUnusedKey: 'should-be-stripped',
  } as unknown as Partial<typeof DEFAULT_SITE_CONFIG>;

  const cleanConfig = sanitizeSiteConfigPayload(
    DEFAULT_SITE_CONFIG,
    dirtyPatch,
    '2026-12-08T00:00:00.000Z'
  );
  assert.equal(cleanConfig.id, 'main');
  assert.equal(cleanConfig.brandName, DEFAULT_SITE_CONFIG.brandName);
  assert.equal(cleanConfig.headerCtaLabel.length, SITE_CONFIG_MAX_LENGTHS.headerCtaLabel);
  assert.equal(cleanConfig.announcementText.length, SITE_CONFIG_MAX_LENGTHS.announcementText);
  assert.equal(cleanConfig.officeAddress, 'Corporate Chambers - Uttam Nagar, New Delhi - 110059');
  assert.equal('legacyUnusedKey' in cleanConfig, false);
  for (const key of Object.keys(cleanConfig)) {
    assert.ok(
      (SITE_CONFIG_ALLOWED_KEYS as readonly string[]).includes(key),
      `Unexpected SiteConfig key: ${key}`
    );
  }

  // 3. mergeRemoteSiteConfig authoritatively overlays live remote Firestore edits over code defaults
  const mergedRemote = mergeRemoteSiteConfig(DEFAULT_SITE_CONFIG, {
    officeAddress: 'Corporate Chambers - Uttam Nagar, New Delhi - 110059',
    contactPhone: '+91 9576906711',
    contactEmail: 'advisory@tiyaso.in',
    regionalOffices: 'New Delhi · Gaya Bihar · Patna · Gonda Up',
    updatedAt: '2026-11-30T18:21:10.734Z',
  });
  assert.equal(mergedRemote.officeAddress, 'Corporate Chambers - Uttam Nagar, New Delhi - 110059');
  assert.equal(mergedRemote.contactPhone, '+91 9576906711');
  assert.equal(mergedRemote.contactEmail, 'advisory@tiyaso.in');
  assert.equal(mergedRemote.regionalOffices, 'New Delhi · Gaya Bihar · Patna · Gonda Up');
  assert.equal(mergedRemote.updatedAt, '2026-11-30T18:21:10.734Z');

  // 4. Every seeded blog post, service, and FAQ sanitizes strictly within allowed keys & rule bounds
  for (const post of INITIAL_BLOG_POSTS) {
    const clean = sanitizeBlogPostPayload(post);
    for (const key of Object.keys(clean)) {
      assert.ok(
        (BLOG_POST_ALLOWED_KEYS as readonly string[]).includes(key),
        `Unexpected BlogPost key on ${post.id}: ${key}`
      );
    }
    assert.ok(clean.title.length >= 4 && clean.title.length <= 200);
    assert.ok(clean.readTimeMinutes >= 1 && clean.readTimeMinutes <= 60);
    assert.ok(!clean.references || clean.references.length <= 12);
    assert.ok(!clean.faqs || clean.faqs.length <= 10);
  }
  for (const svc of INITIAL_SERVICES) {
    const clean = sanitizeServiceItemPayload(svc);
    for (const key of Object.keys(clean)) {
      assert.ok(
        (SERVICE_ITEM_ALLOWED_KEYS as readonly string[]).includes(key),
        `Unexpected ServiceItem key on ${svc.id}: ${key}`
      );
    }
  }
  for (const faq of INITIAL_FAQS) {
    const clean = sanitizeFaqItemPayload(faq);
    for (const key of Object.keys(clean)) {
      assert.ok(
        (FAQ_ITEM_ALLOWED_KEYS as readonly string[]).includes(key),
        `Unexpected FaqItem key on ${faq.id}: ${key}`
      );
    }
  }

  // 5. Actionable admin Firestore write error formatting
  assert.match(
    formatAdminFirestoreWriteError(new Error('permission-denied: Missing or insufficient permissions'), 'site configuration'),
    /permission denied/i
  );
  assert.match(
    formatAdminFirestoreWriteError(new Error('Quota exceeded for free daily write units'), 'blog post'),
    /quota exceeded/i
  );
  assert.match(
    formatAdminFirestoreWriteError(new Error('Failed to get document because the client is offline'), 'service item'),
    /internet connection/i
  );

  // 6. Real-time siteConfig onSnapshot listener & non-hardcoded client bindings
  const contextSrc = fs.readFileSync(path.resolve(rootDir, 'src/context/AdvisoryContext.tsx'), 'utf-8');
  const termsSrc = fs.readFileSync(path.resolve(rootDir, 'src/pages/TermsConditionsPage.tsx'), 'utf-8');
  const navbarSrc = fs.readFileSync(path.resolve(rootDir, 'src/components/Navbar.tsx'), 'utf-8');
  assert.ok(
    contextSrc.includes("doc(db, 'siteConfig', 'main')") && contextSrc.includes('onSnapshot('),
    'AdvisoryContext must subscribe to siteConfig/main via onSnapshot'
  );
  const rulesSrc = fs.readFileSync(path.resolve(rootDir, 'firestore.rules'), 'utf-8');
  assert.ok(
    rulesSrc.includes('data.references[0] is string'),
    'firestore.rules must validate BlogPost.references as a string list matching BlogPost schema'
  );
  assert.ok(contextSrc.includes('assertFirebaseCloudWriteSession'), 'AdvisoryContext must guard admin writes against silent local-only credential skips');
  assert.ok(!termsSrc.includes('Noida, Uttar Pradesh, India'), 'TermsConditionsPage must use dynamic siteConfig.officeAddress');
  assert.ok(!navbarSrc.includes('hidden lg:block bg-navy-950'), 'Navbar announcement bar must be visible across mobile and desktop viewports');
});

test('Initial brand logo preloader conceals raw SEO fallback text in JS browsers, respects reduced motion, and preserves crawler HTML', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    PRELOADER_ELEMENT_ID,
    PRELOADER_EXIT_DURATION_MS,
    PRELOADER_MIN_DWELL_MS,
    computePreloaderRemainingDwellMs,
    computePreloaderRemovalDelayMs,
    dismissInitialPreloader,
  } = await import('./preloader');
  const { renderSeoHtmlDocument } = await import('./serverSeo');

  // 1. Pure dwell timing logic
  assert.equal(PRELOADER_ELEMENT_ID, 'tiyaso-preloader');
  assert.equal(
    computePreloaderRemainingDwellMs({
      startedAtMs: 1000,
      nowMs: 1100,
      minDwellMs: 420,
      prefersReducedMotion: true,
    }),
    0,
    'Reduced motion must dismiss preloader immediately with zero artificial dwell'
  );
  assert.equal(
    computePreloaderRemainingDwellMs({
      startedAtMs: 1000,
      nowMs: 1120,
      minDwellMs: 420,
      prefersReducedMotion: false,
    }),
    300,
    'Fast loads should hold only the remaining dwell time for smooth logo animation'
  );
  assert.equal(
    computePreloaderRemainingDwellMs({
      startedAtMs: 1000,
      nowMs: 1900,
      minDwellMs: 420,
      prefersReducedMotion: false,
    }),
    0,
    'Slower loads that already exceeded minDwellMs must dismiss immediately'
  );
  assert.equal(
    computePreloaderRemainingDwellMs({
      startedAtMs: undefined,
      nowMs: 1900,
      minDwellMs: PRELOADER_MIN_DWELL_MS,
    }),
    0
  );
  assert.equal(computePreloaderRemovalDelayMs(true), 0);
  assert.equal(computePreloaderRemovalDelayMs(false), PRELOADER_EXIT_DURATION_MS + 40);

  // Safe no-op in non-DOM (Node/SSR) environment
  const cleanup = dismissInitialPreloader();
  assert.equal(typeof cleanup, 'function');
  cleanup();

  // 2. index.html contains animated dual-theme logo preloader, JS-only fallback concealment, and noscript override
  const rootDir = process.cwd();
  const indexHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf-8');
  assert.ok(indexHtml.includes('id="tiyaso-preloader"'), 'index.html must include #tiyaso-preloader');
  assert.ok(
    indexHtml.includes("root.classList.add('tiyaso-js', 'tiyaso-loading')"),
    'Synchronous head script must tag html with tiyaso-js and tiyaso-loading before body parses'
  );
  assert.ok(
    indexHtml.includes('html.tiyaso-js [data-ssr-fallback]'),
    'Critical CSS must conceal raw SSR fallback text when JavaScript is active'
  );
  assert.ok(
    indexHtml.includes('/assets/tiyaso-logo-light.png') &&
      indexHtml.includes('/assets/tiyaso-logo-dark.png'),
    'Preloader must include both light and dark transparent brand logos'
  );
  assert.ok(
    indexHtml.includes('#tiyaso-preloader {\n          display: none !important;\n        }'),
    'NoScript fallback must hide #tiyaso-preloader so non-JS crawlers/users see semantic content'
  );
  assert.ok(
    indexHtml.includes('@media (prefers-reduced-motion: reduce)'),
    'Preloader animations must honor prefers-reduced-motion'
  );

  // 3. Server SEO rendering preserves single #tiyaso-preloader and single crawlable SSR fallback
  const rendered = renderSeoHtmlDocument(indexHtml, '/services/ngo-growth');
  assert.equal(rendered.statusCode, 200);
  assert.equal((rendered.html.match(/id="tiyaso-preloader"/g) ?? []).length, 1);
  assert.equal((rendered.html.match(/data-ssr-fallback="tiyaso-seo"/g) ?? []).length, 1);
  assert.ok(rendered.html.includes('/services/ngo-growth'));
});

test('Dynamic chunk recovery detects ES module fetch errors, enforces reload cooldown, and disables dev SW interception', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    CHUNK_RELOAD_COOLDOWN_MS,
    CHUNK_RELOAD_STORAGE_KEY,
    isDynamicImportFetchError,
    recoverFromChunkLoadError,
    shouldTriggerChunkRecoveryReload,
  } = await import('./lazyChunks');

  // 1. Dynamic import error classification across browsers
  assert.equal(
    isDynamicImportFetchError(
      new TypeError('Failed to fetch dynamically imported module: https://example.com/src/pages/PackagesPage.tsx')
    ),
    true
  );
  assert.equal(
    isDynamicImportFetchError(new Error('Importing a module script failed.')),
    true
  );
  assert.equal(
    isDynamicImportFetchError(new Error('Loading chunk 14 failed.')),
    true
  );
  assert.equal(
    isDynamicImportFetchError(new Error('Validation error: email required')),
    false
  );

  // 2. Cooldown loop-protection guard
  assert.equal(shouldTriggerChunkRecoveryReload(null, 100_000), true);
  assert.equal(shouldTriggerChunkRecoveryReload(0, 100_000), true);
  assert.equal(
    shouldTriggerChunkRecoveryReload(100_000 - 5_000, 100_000, CHUNK_RELOAD_COOLDOWN_MS),
    false
  );
  assert.equal(
    shouldTriggerChunkRecoveryReload(100_000 - 20_000, 100_000, CHUNK_RELOAD_COOLDOWN_MS),
    true
  );

  // 3. recoverFromChunkLoadError triggers once and blocks rapid repeat reloads
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  let reloadCount = 0;
  const first = recoverFromChunkLoadError({
    reload: () => {
      reloadCount += 1;
    },
    storage: mockStorage,
    nowMs: 50_000,
  });
  assert.equal(first, true);
  assert.equal(reloadCount, 1);
  assert.equal(store.get(CHUNK_RELOAD_STORAGE_KEY), '50000');

  const secondTooSoon = recoverFromChunkLoadError({
    reload: () => {
      reloadCount += 1;
    },
    storage: mockStorage,
    nowMs: 55_000,
  });
  assert.equal(secondTooSoon, false);
  assert.equal(reloadCount, 1);

  const thirdAfterCooldown = recoverFromChunkLoadError({
    reload: () => {
      reloadCount += 1;
    },
    storage: mockStorage,
    nowMs: 70_000,
  });
  assert.equal(thirdAfterCooldown, true);
  assert.equal(reloadCount, 2);

  // 4. Dev service worker is disabled in vite.config.ts and production-guarded in src/main.tsx
  const rootDir = process.cwd();
  const viteConfigSrc = fs.readFileSync(path.resolve(rootDir, 'vite.config.ts'), 'utf-8');
  const mainSrc = fs.readFileSync(path.resolve(rootDir, 'src/main.tsx'), 'utf-8');
  assert.ok(
    viteConfigSrc.includes('devOptions:\n          {\n          enabled: false') ||
      viteConfigSrc.includes('devOptions: {\n          enabled: false,'),
    'VitePWA devOptions.enabled must be false so dev service worker does not break dynamic module fetches'
  );
  assert.ok(
    mainSrc.includes('if (import.meta.env.PROD)') && mainSrc.includes('vite:preloadError'),
    'src/main.tsx must register SW only in production and listen for vite:preloadError'
  );
});

test('Google Search & AI Search optimization: clean sameAs, Tiyaso Private Limited entity bridge, homepage FAQPage, single H1/main, enriched packages & llms.txt keywords', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    buildPageSeoMeta,
    buildStructuredDataGraph,
    HOMEPAGE_CORE_FAQS,
    isVerifiedEntityProfileUrl,
  } = await import('./seo');
  const { buildLlmsFullTxt, buildLlmsTxt, renderSeoHtmlDocument } = await import('./serverSeo');
  const { INDEXNOW_DEFAULT_KEY } = await import('./backlinkSeo');
  const { DEFAULT_SITE_CONFIG, INITIAL_BLOG_POSTS, INITIAL_SERVICES } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');
  const { INITIAL_PACKAGES, INITIAL_PACKAGE_CATEGORIES } = await import('../data/packages');

  // 1. sameAs URL validator rejects bare social homepages & malformed hosts and accepts real profile URLs
  assert.equal(isVerifiedEntityProfileUrl('https://x.com'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://facebook.com/'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://linkedin.com'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://instagram.com'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://youtube.com'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://linkedin./sudama2ankit'), false);
  assert.equal(isVerifiedEntityProfileUrl('https://www.linkedin.com/company/tiyaso'), true);
  assert.equal(isVerifiedEntityProfileUrl('https://www.instagram.com/tiyasoadvisory'), true);
  assert.equal(isVerifiedEntityProfileUrl('https://facebook.com/tiyaso24'), true);

  // 2. Homepage structured data graph keeps verified profiles, omits bare/malformed roots, bridges "Tiyaso Private Limited", and includes FAQPage + SearchAction
  const graph = buildStructuredDataGraph('/', {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    packages: INITIAL_PACKAGES,
    packageCategories: INITIAL_PACKAGE_CATEGORIES,
    baseUrl: 'https://tiyaso.com',
  })['@graph'] as Array<Record<string, unknown>>;

  const org = graph.find((n) => n['@id'] === 'https://tiyaso.com/#organization');
  const website = graph.find((n) => n['@id'] === 'https://tiyaso.com/#website');
  const homeFaq = graph.find((n) => n['@type'] === 'FAQPage');

  assert.ok(org, 'Organization node must exist');
  assert.deepEqual(org?.sameAs, [
    'https://facebook.com/tiyaso24',
    'https://instagram.com/tiyaso24',
    'https://youtube.com/tiyaso24',
  ]);
  // Verify bare placeholder social roots and malformed hosts are excluded from sameAs
  const placeholderGraph = buildStructuredDataGraph('/', {
    siteConfig: {
      ...DEFAULT_SITE_CONFIG,
      facebookUrl: 'https://facebook.com',
      instagramUrl: 'https://instagram.com/',
      youtubeUrl: 'https://youtube.com',
      twitterUrl: 'https://x.com',
      linkedinUrl: 'https://linkedin./sudama2ankit',
    },
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    packages: INITIAL_PACKAGES,
    packageCategories: INITIAL_PACKAGE_CATEGORIES,
    baseUrl: 'https://tiyaso.com',
  })['@graph'] as Array<Record<string, unknown>>;
  const placeholderOrg = placeholderGraph.find((n) => n['@id'] === 'https://tiyaso.com/#organization');
  assert.equal(placeholderOrg?.sameAs, undefined, 'Placeholder bare roots and malformed URLs must not pollute Organization.sameAs');

  assert.equal(org?.legalName, 'Tiyaso Private Limited');
  assert.ok(
    Array.isArray(org?.alternateName) &&
      (org.alternateName as string[]).includes('Tiyaso Private Limited') &&
      (org.alternateName as string[]).includes('Tiyaso Pvt Ltd'),
    'Organization alternateName must bridge Tiyaso Private Limited and Tiyaso Pvt Ltd'
  );
  assert.ok(Array.isArray(org?.knowsAbout) && (org.knowsAbout as string[]).length >= 8);
  assert.ok(website?.potentialAction, 'WebSite node must expose SearchAction');
  assert.ok(homeFaq, 'Homepage must emit FAQPage JSON-LD for Google Rich Results & AI Overviews');
  assert.equal(
    ((homeFaq?.mainEntity as Array<unknown>) ?? []).length,
    HOMEPAGE_CORE_FAQS.length
  );

  // 3. Packages page title stays within Google SERP 30-60 char budget
  const pkgMeta = buildPageSeoMeta('/packages', {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    baseUrl: 'https://tiyaso.com',
  });
  assert.ok(
    pkgMeta.title.length >= 30 && pkgMeta.title.length <= 60,
    `Packages title length ${pkgMeta.title.length} should stay within 30-60 chars`
  );

  // 4. Rendered HTML has exactly ONE <main> and ONE <h1> (no duplicate noscript landmark/H1) plus enriched FAQs & package deliverables
  const rootDir = process.cwd();
  const indexHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf-8');
  const renderedHome = renderSeoHtmlDocument(indexHtml, '/');
  assert.equal((renderedHome.html.match(/<main\b/g) ?? []).length, 1, 'Homepage must have exactly one <main>');
  assert.equal((renderedHome.html.match(/<h1\b/g) ?? []).length, 1, 'Homepage must have exactly one <h1>');
  assert.ok(renderedHome.html.includes('Tiyaso Private Limited'));
  assert.ok(renderedHome.html.includes('New NGO Starter Pro Package'));
  assert.ok(renderedHome.html.includes('Frequently Asked Questions'));

  const renderedPackages = renderSeoHtmlDocument(indexHtml, '/packages');
  assert.equal((renderedPackages.html.match(/<main\b/g) ?? []).length, 1, '/packages must have exactly one <main>');
  assert.equal((renderedPackages.html.match(/<h1\b/g) ?? []).length, 1, '/packages must have exactly one <h1>');
  assert.ok(renderedPackages.html.includes('NGO Darpan'));
  assert.ok(renderedPackages.html.includes('Business Starter Pro Max Package'));

  // 5. llms.txt & llms-full.txt carry entity aliases, high-intent keyword directory, packages & Q&A
  const llms = buildLlmsTxt('https://tiyaso.com');
  assert.ok(llms.includes('Tiyaso Private Limited'));
  assert.ok(llms.includes('High-Intent Topic & Keyword Directory'));
  assert.ok(llms.includes('Quick Answers for Search & AI Citation'));
  assert.ok(llms.includes('NGO Darpan'));
  assert.ok(llms.includes('E-Anudan'));

  const llmsFull = buildLlmsFullTxt('https://tiyaso.com');
  assert.ok(llmsFull.includes('Included Deliverables:'));

  // 6. Vite config emits IndexNow verification files + excludes rss.xml and .txt from Workbox SW fallback, and .htaccess guards missing .txt/.xml
  const viteConfigSrc = fs.readFileSync(path.resolve(rootDir, 'vite.config.ts'), 'utf-8');
  assert.ok(viteConfigSrc.includes('INDEXNOW_DEFAULT_KEY'));
  assert.ok(viteConfigSrc.includes('indexnow-key.txt'));
  assert.ok(viteConfigSrc.includes('/\\.txt$/'));
  assert.ok(viteConfigSrc.includes('/^\\/rss\\.xml$/'));

  const htaccessSrc = fs.readFileSync(path.resolve(rootDir, 'public/.htaccess'), 'utf-8');
  assert.ok(htaccessSrc.includes('RewriteRule \\.(txt|xml)$ - [R=404,L]'));
  assert.ok(htaccessSrc.includes(INDEXNOW_DEFAULT_KEY));
  assert.ok(fs.existsSync(path.resolve(rootDir, 'public/indexnow-key.txt')));
});

test('Live Contact Us sync to Google & AI search metadata: Firestore siteConfig overrides, dynamic PostalAddress/geo tags, and zero old Noida placeholders', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { parseFirestoreSiteConfigDoc } = await import('./liveSiteConfig');
  const { buildPostalAddress, extractGeoMetaFromAddress } = await import('./seo');
  const { buildLlmsFullTxt, buildLlmsTxt, buildRssFeedXml, renderSeoHtmlDocument } = await import('./serverSeo');
  const { DEFAULT_SITE_CONFIG } = await import('../data/catalog');

  // 1. Firestore REST document parser dynamically maps live Contact Us updates
  const customLiveConfig = parseFirestoreSiteConfigDoc(
    {
      fields: {
        officeAddress: { stringValue: 'Level 9, Nariman Corporate Tower, Mumbai - 400001' },
        regionalOffices: { stringValue: 'New Delhi · Pune · Bengaluru' },
        contactPhone: { stringValue: '+91 90001 12233' },
        whatsappNumber: { stringValue: '+91 90001 44556' },
        contactEmail: { stringValue: 'desk@tiyaso.in' },
        workingHours: { stringValue: 'Monday – Friday · 10:00 AM – 6:00 PM IST' },
        facebookUrl: { stringValue: 'https://facebook.com/tiyaso24' },
        linkedinUrl: { stringValue: 'https://linkedin./sudama2ankit' },
      },
    },
    DEFAULT_SITE_CONFIG
  );

  assert.equal(customLiveConfig.officeAddress, 'Level 9, Nariman Corporate Tower, Mumbai - 400001');
  assert.equal(customLiveConfig.regionalOffices, 'New Delhi · Pune · Bengaluru');
  assert.equal(customLiveConfig.contactPhone, '+91 90001 12233');
  assert.equal(customLiveConfig.whatsappNumber, '+91 90001 44556');
  assert.equal(customLiveConfig.contactEmail, 'desk@tiyaso.in');

  // 2. Dynamic PostalAddress & geo meta parser handles New Delhi and any updated Indian city
  const delhiPostal = buildPostalAddress('Corporate Chambers - Uttam Nagar, New Delhi - 110059');
  assert.equal(delhiPostal.addressLocality, 'New Delhi');
  assert.equal(delhiPostal.addressRegion, 'Delhi');
  assert.equal(delhiPostal.postalCode, '110059');
  assert.deepEqual(extractGeoMetaFromAddress('Corporate Chambers - Uttam Nagar, New Delhi - 110059'), {
    city: 'New Delhi',
    region: 'Delhi',
    geoRegion: 'IN-DL',
    geoPlacename: 'New Delhi, India',
    postalCode: '110059',
  });

  const mumbaiPostal = buildPostalAddress(customLiveConfig.officeAddress);
  assert.equal(mumbaiPostal.addressLocality, 'Mumbai');
  assert.equal(mumbaiPostal.addressRegion, 'Maharashtra');
  assert.equal(mumbaiPostal.postalCode, '400001');
  assert.deepEqual(extractGeoMetaFromAddress(customLiveConfig.officeAddress), {
    city: 'Mumbai',
    region: 'Maharashtra',
    geoRegion: 'IN-MH',
    geoPlacename: 'Mumbai, India',
    postalCode: '400001',
  });

  // 3. SSR HTML, JSON-LD, llms.txt, llms-full.txt & RSS dynamically reflect live Contact Us updates
  const rootDir = process.cwd();
  const indexHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf-8');
  const renderedContact = renderSeoHtmlDocument(indexHtml, '/contact', {
    siteUrl: 'https://tiyaso.com',
    siteConfig: customLiveConfig,
  });
  assert.ok(renderedContact.html.includes('Level 9, Nariman Corporate Tower, Mumbai - 400001'));
  assert.ok(renderedContact.html.includes('+91 90001 12233'));
  assert.ok(renderedContact.html.includes('+91 90001 44556'));
  assert.ok(renderedContact.html.includes('desk@tiyaso.in'));
  assert.ok(renderedContact.html.includes('<meta name="geo.region" content="IN-MH" />'));
  assert.ok(renderedContact.html.includes('<meta name="geo.placename" content="Mumbai, India" />'));
  assert.ok(!renderedContact.html.includes('Pinnacle Corporate Chambers'));
  assert.ok(!renderedContact.html.includes('+91 98110 42780'));

  const dynamicLlms = buildLlmsTxt('https://tiyaso.com', customLiveConfig);
  assert.ok(dynamicLlms.includes('Level 9, Nariman Corporate Tower, Mumbai - 400001'));
  assert.ok(dynamicLlms.includes('+91 90001 12233'));
  assert.ok(dynamicLlms.includes('+91 90001 44556'));
  assert.ok(dynamicLlms.includes('desk@tiyaso.in'));
  assert.ok(!dynamicLlms.includes('Pinnacle Corporate Chambers'));
  assert.ok(!dynamicLlms.includes('+91 98110 42780'));

  const dynamicLlmsFull = buildLlmsFullTxt('https://tiyaso.com', customLiveConfig);
  assert.ok(dynamicLlmsFull.includes('Level 9, Nariman Corporate Tower, Mumbai - 400001'));
  assert.ok(!dynamicLlmsFull.includes('Pinnacle Corporate Chambers'));

  const dynamicRss = buildRssFeedXml('https://tiyaso.com', customLiveConfig);
  assert.ok(dynamicRss.includes('desk@tiyaso.in'));
  assert.ok(!dynamicRss.includes('advisory@tiyaso.com'));

  // 4. Static source & public SEO assets contain zero old Noida placeholder address/phone/email
  const catalogSrc = fs.readFileSync(path.resolve(rootDir, 'src/data/catalog.ts'), 'utf-8');
  const publicLlms = fs.readFileSync(path.resolve(rootDir, 'public/llms.txt'), 'utf-8');
  const publicLlmsFull = fs.readFileSync(path.resolve(rootDir, 'public/llms-full.txt'), 'utf-8');
  const publicRss = fs.readFileSync(path.resolve(rootDir, 'public/rss.xml'), 'utf-8');

  for (const [label, content] of [
    ['index.html', indexHtml],
    ['src/data/catalog.ts', catalogSrc],
    ['public/llms.txt', publicLlms],
    ['public/llms-full.txt', publicLlmsFull],
    ['public/rss.xml', publicRss],
  ] as const) {
    assert.ok(!content.includes('Pinnacle Corporate Chambers'), `${label} must not contain old Noida address`);
    assert.ok(!content.includes('Sector 16B'), `${label} must not contain old Sector 16B Noida address`);
    assert.ok(!content.includes('201301'), `${label} must not contain old 201301 postal code`);
    assert.ok(!content.includes('+91 98110 42780'), `${label} must not contain old +91 98110 42780 phone`);
    assert.ok(!content.includes('advisory@tiyaso.com'), `${label} must not contain old advisory@tiyaso.com email`);
  }
});

test('Digital Shop starts with zero demo products while filtering, cart arithmetic, validation, Firestore sanitizers, and /shop SEO/routing work deterministically', async () => {
  const { INITIAL_DIGITAL_PRODUCTS, LEGACY_DEMO_DIGITAL_PRODUCT_IDS } = await import(
    '../data/shopProducts'
  );
  const {
    addItemToCart,
    buildOrderWhatsAppMessage,
    computeCartTotals,
    computeDiscountPercent,
    filterAndSortDigitalProducts,
    formatInrPrice,
    getDigitalCategoryLabel,
    removeItemFromCart,
    sanitizeDigitalOrderPayload,
    sanitizeDigitalProductPayload,
    setCartItemQuantity,
    validateDigitalProductInput,
    validateShopCheckoutInput,
  } = await import('./shop');
  const { resolveRouteBreadcrumbs } = await import('./breadcrumbs');
  const { buildPageSeoMeta, buildStructuredDataGraph, parseAppRoute } = await import('./seo');
  const { buildLlmsTxt, buildLlmsFullTxt, renderSeoHtmlDocument } = await import('./serverSeo');
  const { DEFAULT_SITE_CONFIG, INITIAL_BLOG_POSTS, INITIAL_SERVICES } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');
  const fs = await import('fs');
  const path = await import('path');

  // 1. Storefront ships clean with zero seeded demo products
  assert.equal(INITIAL_DIGITAL_PRODUCTS.length, 0);
  assert.equal(LEGACY_DEMO_DIGITAL_PRODUCT_IDS.size, 6);
  assert.ok(LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has('prod-ngo-12a-80g-csr-kit'));

  const SAMPLE_PRODUCTS = [
    {
      id: 'prod-digital-101',
      title: 'NGO 12A & 80G Filing Document Pack',
      slug: 'ngo-12a-80g-filing-document-pack',
      category: 'documents' as const,
      vertical: 'ngo-growth' as const,
      shortDescription: 'Editable Trust Deed, Bye-Laws and Form 10A/10AB filing checklist.',
      fullDescription: 'Complete editable document kit for Indian Trusts and Societies.',
      price: 1499,
      originalPrice: 2999,
      currency: 'INR' as const,
      fileFormat: 'DOCX + PDF',
      fileSize: '15 MB',
      version: '2026 Edition',
      licenseType: 'Single Organization License',
      deliveryMethod: 'email_and_whatsapp' as const,
      downloadUrl: '',
      coverImage: '',
      previewHighlights: ['Editable Trust Deed', 'Form 10A checklist'],
      systemRequirements: 'MS Word / PDF Reader',
      badgeText: 'Bestseller',
      featured: true,
      isPublished: true,
      isActive: true,
      displayOrder: 1,
      createdAt: '2026-12-10T10:00:00.000Z',
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'prod-digital-102',
      title: 'Play School Montessori Curriculum PDF',
      slug: 'play-school-montessori-curriculum-pdf',
      category: 'pdf' as const,
      vertical: 'play-school' as const,
      shortDescription: 'Montessori syllabus and lesson plan PDF bundle for preschools.',
      fullDescription: 'Structured Playgroup to UKG Montessori lesson plan handbook.',
      price: 1999,
      originalPrice: 3499,
      currency: 'INR' as const,
      fileFormat: 'PDF Bundle',
      fileSize: '28 MB',
      version: '2026 Edition',
      licenseType: 'Single Campus License',
      deliveryMethod: 'email_and_whatsapp' as const,
      downloadUrl: '',
      coverImage: '',
      previewHighlights: ['Annual Montessori calendar'],
      systemRequirements: 'PDF Reader',
      badgeText: '',
      featured: true,
      isPublished: true,
      isActive: true,
      displayOrder: 2,
      createdAt: '2026-12-10T10:05:00.000Z',
      updatedAt: '2026-12-10T10:05:00.000Z',
    },
    {
      id: 'prod-digital-103',
      title: 'School Fee & Receipt Desktop Software',
      slug: 'school-fee-receipt-desktop-software',
      category: 'software' as const,
      vertical: 'play-school' as const,
      shortDescription: 'Offline billing and receipt generator utility for schools and NGOs.',
      fullDescription: 'Lifetime single-institution fee and receipt software utility.',
      price: 3999,
      originalPrice: 6999,
      currency: 'INR' as const,
      fileFormat: 'Desktop Utility',
      fileSize: '42 MB',
      version: 'v3.0',
      licenseType: 'Lifetime License',
      deliveryMethod: 'email_and_whatsapp' as const,
      downloadUrl: '',
      coverImage: '',
      previewHighlights: ['PDF receipt generator'],
      systemRequirements: 'Windows 10/11',
      badgeText: '',
      featured: false,
      isPublished: true,
      isActive: true,
      displayOrder: 3,
      createdAt: '2026-12-10T10:10:00.000Z',
      updatedAt: '2026-12-10T10:10:00.000Z',
    },
  ];

  // 2. Price & discount formatting
  assert.equal(formatInrPrice(0), 'Free');
  assert.equal(formatInrPrice(1499), '₹1,499');
  assert.equal(formatInrPrice(3999), '₹3,999');
  assert.equal(computeDiscountPercent(1499, 2999), 50);
  assert.equal(computeDiscountPercent(1499, 1499), null);
  assert.equal(computeDiscountPercent(1499, null), null);
  assert.equal(getDigitalCategoryLabel('software'), 'Software');

  // 3. Filtering & sorting
  const softwareOnly = filterAndSortDigitalProducts(SAMPLE_PRODUCTS, {
    category: 'software',
  });
  assert.equal(softwareOnly.length, 1);
  assert.equal(softwareOnly[0].id, 'prod-digital-103');

  const searchHits = filterAndSortDigitalProducts(SAMPLE_PRODUCTS, {
    searchQuery: 'montessori',
  });
  assert.ok(searchHits.some((p) => p.id === 'prod-digital-102'));

  const byPriceAsc = filterAndSortDigitalProducts(SAMPLE_PRODUCTS, {
    sortBy: 'price_asc',
  });
  for (let i = 1; i < byPriceAsc.length; i++) {
    assert.ok(byPriceAsc[i - 1].price <= byPriceAsc[i].price);
  }

  const byPriceDesc = filterAndSortDigitalProducts(SAMPLE_PRODUCTS, {
    sortBy: 'price_desc',
  });
  for (let i = 1; i < byPriceDesc.length; i++) {
    assert.ok(byPriceDesc[i - 1].price >= byPriceDesc[i].price);
  }

  // 4. Cart arithmetic & immutability
  let cart = addItemToCart([], SAMPLE_PRODUCTS[0].id, 1);
  cart = addItemToCart(cart, SAMPLE_PRODUCTS[0].id, 2);
  cart = addItemToCart(cart, SAMPLE_PRODUCTS[2].id, 1);
  assert.equal(cart.length, 2);
  assert.equal(cart[0].quantity, 3);

  cart = setCartItemQuantity(cart, SAMPLE_PRODUCTS[0].id, 2);
  const totals = computeCartTotals(cart, SAMPLE_PRODUCTS);
  assert.equal(totals.itemCount, 3);
  assert.equal(
    totals.subtotal,
    SAMPLE_PRODUCTS[0].price * 2 + SAMPLE_PRODUCTS[2].price
  );
  assert.ok(totals.totalSavings > 0);

  cart = removeItemFromCart(cart, SAMPLE_PRODUCTS[2].id);
  assert.equal(cart.length, 1);

  // 5. Checkout validation
  const emptyTotals = computeCartTotals([], SAMPLE_PRODUCTS);
  assert.ok(
    validateShopCheckoutInput(
      {
        customerName: 'Ananya Sharma',
        customerEmail: 'ananya@trust.org',
        customerPhone: '+91 98765 43210',
        organization: '',
        city: '',
        paymentMethod: 'razorpay',
        paymentReference: '',
        notes: '',
      },
      emptyTotals
    )
  );
  assert.ok(
    validateShopCheckoutInput(
      {
        customerName: 'A',
        customerEmail: 'bad-email',
        customerPhone: '123',
        organization: '',
        city: '',
        paymentMethod: 'razorpay',
        paymentReference: '',
        notes: '',
      },
      totals
    )
  );
  assert.equal(
    validateShopCheckoutInput(
      {
        customerName: 'Ananya Sharma',
        customerEmail: 'ananya@trust.org',
        customerPhone: '+91 98765 43210',
        organization: 'Seva Trust',
        city: 'New Delhi',
        paymentMethod: 'razorpay',
        paymentReference: '',
        notes: '',
      },
      totals
    ),
    null
  );

  // 6. Admin product validation & Firestore sanitizers
  assert.ok(
    validateDigitalProductInput({
      title: 'Hi',
      category: 'pdf',
      shortDescription: 'Too short',
      price: 100,
      fileFormat: 'PDF',
    })
  );
  assert.ok(
    validateDigitalProductInput({
      ...SAMPLE_PRODUCTS[0],
      downloadUrl: 'javascript:alert(1)',
    })
  );
  assert.equal(validateDigitalProductInput(SAMPLE_PRODUCTS[0]), null);

  const sanitizedProduct = sanitizeDigitalProductPayload({
    ...SAMPLE_PRODUCTS[0],
    downloadUrl: 'javascript:alert(1)',
  });
  assert.equal(sanitizedProduct.downloadUrl, '');
  assert.equal(sanitizedProduct.currency, 'INR');

  const sanitizedOrder = sanitizeDigitalOrderPayload({
    id: 'ord-test-1',
    referenceCode: 'TSO-2601',
    customerName: 'Ananya Sharma',
    customerEmail: 'ananya@trust.org',
    customerPhone: '+91 98765 43210',
    organization: 'Seva Trust',
    city: 'New Delhi',
    items: [
      {
        productId: SAMPLE_PRODUCTS[0].id,
        title: SAMPLE_PRODUCTS[0].title,
        category: SAMPLE_PRODUCTS[0].category,
        fileFormat: SAMPLE_PRODUCTS[0].fileFormat,
        unitPrice: SAMPLE_PRODUCTS[0].price,
        quantity: 1,
        lineTotal: SAMPLE_PRODUCTS[0].price,
      },
    ],
    subtotal: SAMPLE_PRODUCTS[0].price,
    discountAmount: 0,
    totalAmount: SAMPLE_PRODUCTS[0].price,
    currency: 'INR',
    paymentMethod: 'razorpay',
    paymentReference: 'pay_Rzp987654',
    status: 'Pending Payment',
    notes: 'Urgent',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  });
  assert.equal(sanitizedOrder.status, 'Pending Payment');
  assert.equal(sanitizedOrder.paymentMethod, 'razorpay');
  assert.ok(buildOrderWhatsAppMessage(sanitizedOrder).includes('TSO-2601'));
  assert.ok(buildOrderWhatsAppMessage(sanitizedOrder).includes('Razorpay'));

  // 7. Routing, breadcrumbs, SEO metadata, JSON-LD, llms.txt & SSR HTML for /shop
  assert.deepEqual(parseAppRoute('/shop'), {
    kind: 'static',
    pathname: '/shop',
    staticRoute: '/shop',
  });
  const crumbs = resolveRouteBreadcrumbs('/shop');
  assert.deepEqual(crumbs, [
    { label: 'Home', href: '/' },
    { label: 'Digital Shop', href: '/shop' },
  ]);

  const shopMeta = buildPageSeoMeta('/shop', {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    baseUrl: 'https://tiyaso.com',
  });
  assert.ok(shopMeta.title.includes('Digital Shop'));
  assert.equal(shopMeta.canonicalUrl, 'https://tiyaso.com/shop');

  const shopGraph = buildStructuredDataGraph('/shop', {
    siteConfig: DEFAULT_SITE_CONFIG,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    blogPosts: INITIAL_BLOG_POSTS,
    digitalProducts: SAMPLE_PRODUCTS,
    baseUrl: 'https://tiyaso.com',
  }) as { '@graph': Array<Record<string, unknown>> };
  assert.ok(shopGraph['@graph'].some((n) => n['@type'] === 'CollectionPage'));
  assert.ok(shopGraph['@graph'].some((n) => n['@type'] === 'ItemList'));

  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const renderedShop = renderSeoHtmlDocument(indexHtml, '/shop', {
    siteUrl: 'https://tiyaso.com',
  });
  assert.equal(renderedShop.statusCode, 200);
  assert.ok(renderedShop.html.includes('Digital Shop'));
  assert.ok(!renderedShop.html.includes('NGO 12A, 80G & CSR-1 Complete Compliance'));
  assert.ok(buildLlmsTxt('https://tiyaso.com').includes('https://tiyaso.com/shop'));
  assert.ok(
    !buildLlmsFullTxt('https://tiyaso.com').includes('NGO 12A, 80G & CSR-1 Complete Compliance')
  );
});

test('Payment Gateways integration supports Razorpay, Cashfree, Paytm, PayU Money, PhonePe, Instamojo and removes legacy manual payment methods', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { INITIAL_PAYMENT_GATEWAYS, PAYMENT_GATEWAY_ENV_SPECS } = await import(
    '../data/paymentGateways'
  );
  const {
    PAYMENT_GATEWAY_IDS,
    getPaymentGatewayLabel,
    isValidPaymentGatewayId,
    mergePaymentGatewaysWithDefaults,
    resolveCheckoutGateways,
    sanitizePaymentGatewayPayload,
    setDefaultPaymentGateway,
    validateGatewayCheckoutUrl,
    validatePaymentGatewayInput,
  } = await import('./paymentGateways');
  const {
    computePayuRequestHash,
    computePhonePeVerifyHeader,
    computeRazorpaySignature,
    inspectServerPaymentGatewayEnv,
    verifyRazorpaySignature,
  } = await import('./paymentCrypto');
  const {
    computeCartTotals,
    sanitizeDigitalProductPayload,
    validateShopCheckoutInput,
  } = await import('./shop');

  // 1. All 6 required Indian payment gateways are present and legacy methods are rejected
  assert.deepEqual(PAYMENT_GATEWAY_IDS, [
    'razorpay',
    'cashfree',
    'paytm',
    'payu',
    'phonepe',
    'instamojo',
  ]);
  assert.equal(INITIAL_PAYMENT_GATEWAYS.length, 6);
  assert.equal(Object.keys(PAYMENT_GATEWAY_ENV_SPECS).length, 6);
  for (const id of PAYMENT_GATEWAY_IDS) {
    assert.equal(isValidPaymentGatewayId(id), true);
    assert.ok(getPaymentGatewayLabel(id).length > 3);
  }
  assert.equal(isValidPaymentGatewayId('upi'), false);
  assert.equal(isValidPaymentGatewayId('bank_transfer'), false);
  assert.equal(isValidPaymentGatewayId('whatsapp_assisted'), false);

  // Shop checkout rejects removed legacy manual methods
  const sampleProduct = sanitizeDigitalProductPayload({
    id: 'prod-gw-test',
    slug: 'gw-test',
    title: 'Play School Compliance Kit',
    category: 'pdf',
    vertical: 'play-school',
    shortDescription: 'Play school compliance PDF kit for founders.',
    fullDescription: 'Complete compliance PDF kit with templates.',
    price: 1499,
    originalPrice: 2499,
    currency: 'INR',
    fileFormat: 'PDF',
    fileSize: '4 MB',
    version: 'v1.0',
    licenseType: 'Single Organization',
    deliveryMethod: 'instant_download',
    downloadUrl: '',
    coverImage: '',
    previewHighlights: ['SOP manual'],
    systemRequirements: 'PDF Reader',
    badgeText: '',
    featured: false,
    isPublished: true,
    isActive: true,
    displayOrder: 1,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  });
  const sampleTotals = computeCartTotals(
    [{ productId: sampleProduct.id, quantity: 1 }],
    [sampleProduct]
  );
  for (const legacyMethod of ['upi', 'bank_transfer', 'whatsapp_assisted']) {
    const err = validateShopCheckoutInput(
      {
        customerName: 'Ananya Sharma',
        customerEmail: 'ananya@trust.org',
        customerPhone: '+91 98765 43210',
        organization: '',
        city: '',
        paymentMethod: legacyMethod as never,
        paymentReference: '',
        notes: '',
      },
      sampleTotals
    );
    assert.ok(err, `Expected legacy method "${legacyMethod}" to be rejected`);
  }

  // 2. HTTPS-only hosted checkout URL validation blocks unsafe schemes & SSRF hosts
  assert.equal(validateGatewayCheckoutUrl(''), null);
  assert.equal(validateGatewayCheckoutUrl('https://rzp.io/l/tiyaso-shop'), null);
  assert.ok(validateGatewayCheckoutUrl('http://rzp.io/l/insecure'));
  assert.ok(validateGatewayCheckoutUrl('javascript:alert(1)'));
  assert.ok(validateGatewayCheckoutUrl('https://localhost:3000/pay'));
  assert.ok(validateGatewayCheckoutUrl('https://127.0.0.1/pay'));
  assert.ok(validateGatewayCheckoutUrl('https://169.254.169.254/latest/meta-data'));

  // 3. Gateway validation, payload sanitization (strips secret keys), default promotion & checkout ordering
  assert.equal(validatePaymentGatewayInput(INITIAL_PAYMENT_GATEWAYS[0]), null);
  assert.ok(
    validatePaymentGatewayInput({
      ...INITIAL_PAYMENT_GATEWAYS[0],
      checkoutUrl: 'http://insecure.example.com',
    })
  );

  const sanitized = sanitizePaymentGatewayPayload({
    ...INITIAL_PAYMENT_GATEWAYS[1],
    enabled: true,
    checkoutUrl: 'https://payments.cashfree.com/forms/tiyaso',
    // Simulate attempted secret injection — must be stripped
    ...({ secretKey: 'cfsk_live_LEAKED', apiKey: 'should_not_persist' } as Record<string, unknown>),
  });
  assert.ok(sanitized);
  assert.equal('secretKey' in (sanitized as unknown as Record<string, unknown>), false);
  assert.equal('apiKey' in (sanitized as unknown as Record<string, unknown>), false);

  const merged = mergePaymentGatewaysWithDefaults([
    { ...INITIAL_PAYMENT_GATEWAYS[1], enabled: true },
  ]);
  assert.equal(merged.length, 6);

  const withCashfreeDefault = setDefaultPaymentGateway(merged, 'cashfree');
  const checkoutList = resolveCheckoutGateways(withCashfreeDefault);
  assert.equal(checkoutList[0].id, 'cashfree');
  assert.equal(checkoutList[0].isDefault, true);
  assert.equal(checkoutList.filter((g) => g.isDefault).length, 1);

  // 4. Server crypto helpers & env inspection (zero secret leaks)
  const fakeEnv = {
    RAZORPAY_KEY_ID: 'rzp_test_1234567890abcd',
    RAZORPAY_KEY_SECRET: 'super_secret_razorpay_value',
    CASHFREE_APP_ID: 'CF_APP_987654321',
    CASHFREE_SECRET_KEY: '',
  };
  const envReport = inspectServerPaymentGatewayEnv(fakeEnv);
  const rzpStatus = envReport.find((s) => s.id === 'razorpay')!;
  const cfStatus = envReport.find((s) => s.id === 'cashfree')!;
  assert.equal(rzpStatus.credentialsConfigured, true);
  assert.deepEqual(rzpStatus.missingEnvVars, []);
  assert.ok(rzpStatus.keyPreview.includes('rzp_'));
  assert.ok(!JSON.stringify(envReport).includes('super_secret_razorpay_value'));
  assert.equal(cfStatus.credentialsConfigured, false);
  assert.deepEqual(cfStatus.missingEnvVars, ['CASHFREE_SECRET_KEY']);

  const rzpSig = computeRazorpaySignature('order_123', 'pay_456', 'test_secret_key');
  assert.equal(
    verifyRazorpaySignature('order_123', 'pay_456', rzpSig, 'test_secret_key'),
    true
  );
  assert.equal(
    verifyRazorpaySignature('order_123', 'pay_456', rzpSig.replace(/^./, rzpSig[0] === 'a' ? 'b' : 'a'), 'test_secret_key'),
    false
  );
  const payuHash = computePayuRequestHash({
    key: 'gtKFFx',
    txnid: 'TSO1001',
    amount: '1499.00',
    productinfo: 'Compliance Kit',
    firstname: 'Ananya',
    email: 'ananya@trust.org',
    salt: 'eCwWELxi',
  });
  assert.equal(payuHash.length, 128);
  const phonePeHeader = computePhonePeVerifyHeader(
    'eyJtZXJjaGFudElkIjoiVEVTVCJ9',
    '/pg/v1/pay',
    'salt_key_123',
    '1'
  );
  assert.ok(/^[a-f0-9]{64}###1$/.test(phonePeHeader));

  // 5. Parity checks: .env.example & firestore.rules contain all 6 gateways and zero legacy methods
  const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf-8');
  for (const spec of Object.values(PAYMENT_GATEWAY_ENV_SPECS)) {
    for (const envVar of spec.requiredEnvVars) {
      assert.ok(envExample.includes(`${envVar}=`), `Expected .env.example to define ${envVar}`);
    }
  }
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
  assert.ok(rulesText.includes('match /paymentGateways/{gatewayId}'));
  assert.ok(rulesText.includes("'cashfree'") && rulesText.includes("'payu'"));
  assert.ok(!rulesText.includes("'bank_transfer'"));
  assert.ok(!rulesText.includes("'whatsapp_assisted'"));
});

test('Post-payment downloads unlock cleanly on screen, escape email HTML, block unsafe URLs, and parse gateway returns', async () => {
  const {
    buildDigitalDownloadEmailContent,
    buildDownloadReceiptText,
    isOrderUnlockedForDownload,
    isSafePublicDownloadUrl,
    parseShopReturnQuery,
    resolveOrderDownloadItems,
  } = await import('./paymentDownloads');
  const fs = await import('node:fs');
  const path = await import('node:path');

  // 1. Safe public URL validation blocks javascript:, data:, localhost, and cloud metadata IPs
  assert.equal(isSafePublicDownloadUrl('https://files.tiyaso.com/kits/ngo-kit.pdf'), true);
  assert.equal(isSafePublicDownloadUrl('javascript:alert(1)'), false);
  assert.equal(isSafePublicDownloadUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafePublicDownloadUrl('http://127.0.0.1/secret.pdf'), false);
  assert.equal(isSafePublicDownloadUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicDownloadUrl('http://localhost:3000/admin'), false);

  // 2. Order download unlock rules
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 1499, status: 'Pending Payment' }, false),
    false
  );
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 1499, status: 'Pending Payment' }, true),
    true
  );
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 1499, status: 'Payment Verified' }, false),
    true
  );
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 1499, status: 'Delivered' }, false),
    true
  );
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 0, status: 'Pending Payment' }, false),
    true
  );
  assert.equal(
    isOrderUnlockedForDownload({ totalAmount: 0, status: 'Cancelled' }, true),
    false
  );

  // 3. Resolve order download items strips unsafe URLs and hides paid links while pending
  const sampleProducts = [
    {
      id: 'prod-1',
      title: 'NGO 12A & 80G Handbook',
      slug: 'ngo-handbook',
      category: 'pdf' as const,
      shortDescription: 'Complete statutory compliance handbook.',
      fullDescription: 'Full compliance handbook.',
      price: 999,
      originalPrice: 1499,
      currency: 'INR',
      fileFormat: 'PDF',
      fileSize: '8 MB',
      version: 'v1.0',
      licenseType: 'Single Organization License',
      deliveryMethod: 'instant_download' as const,
      downloadUrl: 'https://files.tiyaso.com/ngo-12a-80g.pdf',
      coverImage: '',
      previewHighlights: [],
      systemRequirements: '',
      badgeText: '',
      featured: true,
      isPublished: true,
      isActive: true,
      displayOrder: 1,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'prod-bad-url',
      title: 'Unsafe Link Test',
      slug: 'unsafe-test',
      category: 'documents' as const,
      shortDescription: 'Tests javascript URL blocking.',
      fullDescription: 'Tests javascript URL blocking.',
      price: 0,
      originalPrice: null,
      currency: 'INR',
      fileFormat: 'DOCX',
      fileSize: '1 MB',
      version: 'v1.0',
      licenseType: 'Single License',
      deliveryMethod: 'instant_download' as const,
      downloadUrl: 'javascript:alert(1)',
      coverImage: '',
      previewHighlights: [],
      systemRequirements: '',
      badgeText: '',
      featured: false,
      isPublished: true,
      isActive: true,
      displayOrder: 2,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const paidOrder = {
    id: 'ord-1001',
    referenceCode: 'TSO-2026-1001',
    customerName: 'Priya Sharma',
    customerEmail: 'priya@ngo.in',
    customerPhone: '+91 98110 11223',
    organization: 'Asha Foundation',
    city: 'New Delhi',
    items: [
      {
        productId: 'prod-1',
        title: 'NGO 12A & 80G Handbook',
        category: 'pdf' as const,
        fileFormat: 'PDF',
        unitPrice: 999,
        quantity: 1,
        lineTotal: 999,
      },
      {
        productId: 'prod-bad-url',
        title: 'Unsafe Link Test',
        category: 'documents' as const,
        fileFormat: 'DOCX',
        unitPrice: 0,
        quantity: 1,
        lineTotal: 0,
      },
    ],
    subtotal: 999,
    discountAmount: 0,
    totalAmount: 999,
    currency: 'INR',
    paymentMethod: 'razorpay' as const,
    paymentReference: 'pay_RzpTest999',
    notes: '',
    status: 'Pending Payment' as const,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };

  const pendingResolved = resolveOrderDownloadItems(paidOrder, sampleProducts, false);
  assert.equal(pendingResolved[0].unlocked, false);
  assert.equal(pendingResolved[0].downloadUrl, '');
  assert.equal(pendingResolved[1].unlocked, true);
  assert.equal(pendingResolved[1].downloadUrl, ''); // javascript: URL stripped

  const verifiedResolved = resolveOrderDownloadItems(
    { ...paidOrder, status: 'Payment Verified' },
    sampleProducts,
    false
  );
  assert.equal(verifiedResolved[0].unlocked, true);
  assert.equal(verifiedResolved[0].downloadUrl, 'https://files.tiyaso.com/ngo-12a-80g.pdf');

  // 4. Receipt text contains reference, payment ID, and unlocked URL
  const receipt = buildDownloadReceiptText(
    { ...paidOrder, status: 'Payment Verified' },
    verifiedResolved
  );
  assert.ok(receipt.includes('TSO-2026-1001'));
  assert.ok(receipt.includes('pay_RzpTest999'));
  assert.ok(receipt.includes('https://files.tiyaso.com/ngo-12a-80g.pdf'));

  // 5. Email HTML escapes XSS payloads and blocks unsafe download URLs
  const email = buildDigitalDownloadEmailContent({
    customerName: '<img src=x onerror=alert(1)>',
    customerEmail: 'priya@ngo.in',
    referenceCode: 'TSO-2026-1001',
    paymentMethod: 'razorpay',
    paymentReference: 'pay_<script>xss</script>',
    totalAmount: 999,
    items: [
      {
        title: '<b>Kit</b> & Guide',
        fileFormat: 'PDF',
        quantity: 1,
        unitPrice: 999,
        downloadUrl: 'https://files.tiyaso.com/ngo-12a-80g.pdf',
      },
      {
        title: 'Malicious Link Product',
        fileFormat: 'PDF',
        quantity: 1,
        unitPrice: 0,
        downloadUrl: 'javascript:alert(1)',
      },
    ],
  });
  assert.equal(email.downloadableCount, 1);
  assert.ok(!email.html.includes('<img src=x onerror=alert(1)>'));
  assert.ok(!email.html.includes('<script>xss</script>'));
  assert.ok(!email.html.includes('javascript:alert(1)'));
  assert.ok(email.html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(email.html.includes('https://files.tiyaso.com/ngo-12a-80g.pdf'));

  // 6. Gateway return query parser handles Cashfree, PayU, PhonePe, Instamojo
  assert.deepEqual(
    parseShopReturnQuery('?gateway=cashfree&order_id=TSO_2026_1001'),
    {
      gateway: 'cashfree',
      orderRef: 'TSO_2026_1001',
      cashfreeOrderId: 'TSO_2026_1001',
      paymentId: undefined,
      status: undefined,
    }
  );
  assert.deepEqual(
    parseShopReturnQuery('?gateway=payu&status=success&ref=TSO-2026-1001&mihpayid=998877'),
    {
      gateway: 'payu',
      orderRef: 'TSO-2026-1001',
      cashfreeOrderId: undefined,
      paymentId: '998877',
      status: 'success',
    }
  );
  assert.equal(parseShopReturnQuery('?gateway=unknown&ref=123'), null);

  // 7. Regression guard: ShopManagementPanel must not use iframe-blocked window.confirm
  const shopPanelCode = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/ShopManagementPanel.tsx'),
    'utf-8'
  );
  assert.ok(!shopPanelCode.includes('window.confirm'));
  assert.ok(shopPanelCode.includes('Confirm Delete'));
});

test('Digital India route exposes 6 numbered complete setup offerings with verified assets, SEO, sitemap, and breadcrumbs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { DIGITAL_INDIA_SETUPS } = await import('../data/digitalIndiaSetups');
  const {
    DEFAULT_SITE_CONFIG,
    INITIAL_BLOG_POSTS,
    INITIAL_SERVICES,
  } = await import('../data/catalog');
  const { INITIAL_FAQS } = await import('../data/faqs');
  const { resolveRouteBreadcrumbs } = await import('./breadcrumbs');
  const {
    buildPageSeoMeta,
    buildSitemapXml,
    parseAppRoute,
  } = await import('./seo');
  const { buildLlmsTxt, renderSeoHtmlDocument } = await import('./serverSeo');

  assert.equal(DIGITAL_INDIA_SETUPS.length, 6);
  assert.deepEqual(
    DIGITAL_INDIA_SETUPS.map((s) => s.number),
    ['01', '02', '03', '04', '05', '06']
  );

  // Exact image paths exist on disk in numbered order
  const expectedFiles = [
    '/assets/aistudio/1_-Tiyaso_638ae180.jpg',
    '/assets/aistudio/2_-_Tiyaso_meeting_room_6665ecef.jpg',
    '/src/assets/images/online_teaching_studio_setup_1797947918086.jpg',
    '/assets/aistudio/4_-_AdvertisingDisplay-Boards_by_tiyaso_12382312.jpg',
    '/assets/aistudio/5_-_3d_advertising_pannal_by_Tiyaso_5bd2a341.jpg',
    '/src/assets/images/bulk_computer_lab_setup_1797948185844.jpg',
  ];
  assert.deepEqual(
    DIGITAL_INDIA_SETUPS.map((s) => s.image),
    expectedFiles
  );
  assert.equal(DIGITAL_INDIA_SETUPS[2].imageFit, 'cover');
  assert.equal(DIGITAL_INDIA_SETUPS[5].imageFit, 'cover');
  for (const relPath of expectedFiles) {
    const cleanRel = relPath.replace(/^\/+/, '');
    const diskPath = relPath.startsWith('/src/')
      ? path.resolve(process.cwd(), cleanRel)
      : path.resolve(process.cwd(), 'public', cleanRel);
    assert.ok(fs.existsSync(diskPath), `Missing image asset: ${diskPath}`);
  }

  // Routing & breadcrumbs
  assert.deepEqual(parseAppRoute('/services/digital-india'), {
    kind: 'static',
    pathname: '/services/digital-india',
    staticRoute: '/services/digital-india',
  });
  const crumbs = resolveRouteBreadcrumbs('/services/digital-india');
  assert.equal(crumbs.length, 3);
  assert.equal(crumbs[0].href, '/');
  assert.equal(crumbs[1].href, '/services');
  assert.equal(crumbs[2].label, 'Digital India');
  assert.equal(crumbs[2].href, '/services/digital-india');

  // SEO meta, sitemap, llms.txt & SSR HTML
  const meta = buildPageSeoMeta('/services/digital-india', {
    siteConfig: DEFAULT_SITE_CONFIG,
    blogPosts: INITIAL_BLOG_POSTS,
    services: INITIAL_SERVICES,
    faqs: INITIAL_FAQS,
    baseUrl: 'https://tiyaso.com',
  });
  assert.ok(meta.title.includes('Digital India'));
  assert.equal(meta.canonicalUrl, 'https://tiyaso.com/services/digital-india');
  assert.ok(meta.ogImage.endsWith('/assets/aistudio/1_-Tiyaso_638ae180.jpg'));

  const sitemap = buildSitemapXml('https://tiyaso.com', INITIAL_BLOG_POSTS);
  assert.ok(sitemap.includes('https://tiyaso.com/services/digital-india'));
  assert.ok(buildLlmsTxt('https://tiyaso.com').includes('https://tiyaso.com/services/digital-india'));

  const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
  const rendered = renderSeoHtmlDocument(indexHtml, '/services/digital-india', {
    siteUrl: 'https://tiyaso.com',
  });
  assert.equal(rendered.statusCode, 200);
  assert.ok(rendered.html.includes('Digital Classroom Setup for School, College &amp; Coaching'));
  assert.ok(rendered.html.includes('3D Advertisement Panel Setup for Building'));
  assert.ok(rendered.html.includes('Bulk Computer Setup for Schools, Colleges, Offices &amp; Training Centers'));
});

