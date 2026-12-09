import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { CsrDonorInquiryForm } from '../components/CsrDonorInquiryForm';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { HeroImageLoader } from '../components/HeroImageLoader';
import { ReadTimeBadge } from '../components/ReadTimeBadge';
import { TableOfContents } from '../components/TableOfContents';
import { VerticalFaqSection } from '../components/VerticalFaqSection';
import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICALS } from '../data/catalog';
import type { RoutePath, VerticalSlug } from '../types/advisory';
import {
  type ContactInquiryField,
  validateContactInquiryField,
  validateContactInquiryWithZod,
} from '../utils/enquirySchemas';
import { TestimonialCarouselSkeleton } from '../components/HomeSkeletons';
import {
  PackagesPageLazy,
  TestimonialCarouselLazy,
} from '../utils/lazyChunks';
import { estimateVerticalPageReadTime } from '../utils/readTime';
import { buildWhatsAppUrl } from '../utils/seo';

const TestimonialCarousel = TestimonialCarouselLazy.Component;

export function VerticalLandingPage({ slug }: { slug: VerticalSlug }) {
  const { services, faqs, blogPosts, navigate, openBookingModal, submitInquiry, siteConfig } =
    useAdvisory();
  const meta = VERTICALS[slug];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const verticalContentRef = useRef<HTMLDivElement>(null);

  // Vertical Enquiry Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(`${meta.shortTitle} Consultation Inquiry`);
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Partial<Record<ContactInquiryField, boolean>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery('');
    setSelectedSubCategory('all');
    setSubject(`${meta.shortTitle} Consultation Inquiry`);
    setSubmittedNotice(null);
    setTouched({});
    setErrors({});
  }, [slug, meta.shortTitle]);

  const validateEnquiryField = (field: ContactInquiryField, value: string) => {
    const issue = validateContactInquiryField(field, value);
    setErrors((prev) => {
      const next = { ...prev };
      if (issue) {
        next[field] = issue;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleEnquiryFieldChange = (
    field: ContactInquiryField,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);
    if (touched[field] || errors[field]) {
      validateEnquiryField(field, value);
    }
  };

  const handleEnquiryFieldBlur = (field: ContactInquiryField, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateEnquiryField(field, value);
  };

  const enquiryBorderClass = (field: ContactInquiryField, value: string) => {
    if (errors[field]) {
      return 'border-rose-500 dark:border-rose-500 focus:border-rose-500';
    }
    if (touched[field] && value.trim()) {
      return 'border-emerald-500/80 dark:border-emerald-500/70 focus:border-emerald-600';
    }
    return 'border-slate-300 dark:border-slate-700 focus:border-[#C8921F]';
  };

  const verticalServices = useMemo(
    () =>
      services
        .filter((s) => s.vertical === slug && s.active)
        .sort((a, b) => a.number - b.number),
    [services, slug]
  );

  const verticalFaqs = useMemo(
    () => faqs.filter((f) => f.vertical === slug && f.active),
    [faqs, slug]
  );

  const verticalReadTime = useMemo(
    () => estimateVerticalPageReadTime(meta, verticalServices, verticalFaqs),
    [meta, verticalServices, verticalFaqs]
  );

  const subCategories = useMemo(() => {
    const set = new Set<string>();
    verticalServices.forEach((s) => {
      if (s.subCategory) set.add(s.subCategory);
    });
    return Array.from(set);
  }, [verticalServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return verticalServices.filter((s) => {
      if (
        selectedSubCategory !== 'all' &&
        s.subCategory !== selectedSubCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        (s.subCategory && s.subCategory.toLowerCase().includes(q))
      );
    });
  }, [verticalServices, selectedSubCategory, searchQuery]);

  const groupedServices = useMemo(() => {
    const groups = new Map<string, typeof filteredServices>();
    filteredServices.forEach((svc) => {
      const key = svc.subCategory || 'Advisory Services';
      const list = groups.get(key) ?? [];
      list.push(svc);
      groups.set(key, list);
    });
    return Array.from(groups.entries());
  }, [filteredServices]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = validateContactInquiryWithZod({
      name,
      email,
      phone,
      vertical: slug,
      subject,
      message,
    });
    if (!parsed.success || !parsed.data) {
      setTouched({
        name: true,
        email: true,
        phone: true,
        subject: true,
        message: true,
      });
      setErrors(parsed.errors);
      return;
    }
    const { notification } = await submitInquiry({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      vertical: slug,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
    setSubmittedNotice(
      `Enquiry received for our ${meta.shortTitle} desk. Automated acknowledgement sent to ${notification.recipientEmail}.`
    );
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
    setTouched({});
    setErrors({});
  };

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      {/* Vertical Hero */}
      <section className="relative bg-[#061229] text-white overflow-hidden">
        <div className="absolute inset-0">
          <HeroImageLoader
            src={meta.heroImage}
            alt={meta.heroAlt}
            fallbackTitle={meta.title}
            preset="hero"
            width={1376}
            height={768}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-[#061229]/95 via-[#061229]/85 to-[#061229]/60 sm:to-[#061229]/55"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 lg:py-20 space-y-4 sm:space-y-6">
          <div className="max-w-3xl space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <span className="text-[11px] sm:text-xs font-semibold text-[#F0C466] tabular-nums">
                Vertical {meta.indexLabel} · {verticalServices.length} Active Services
              </span>
              <ReadTimeBadge estimate={verticalReadTime} tone="hero" />
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-snug sm:leading-tight text-white">
              {meta.title}
            </h1>
            <p className="text-xs sm:text-base text-[#F0C466]/90">
              {meta.hindiSubtitle}
            </p>
            <p className="text-[13.5px] sm:text-base text-slate-200 leading-relaxed">
              {meta.description}
            </p>
            <div className="pt-1 sm:pt-2 grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => openBookingModal({ vertical: slug })}
                className="inline-flex items-center justify-center gap-2 h-12 sm:h-auto px-5 sm:px-6 sm:py-3 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm transition-all active:scale-[0.98]"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Book {meta.shortTitle} Consultation</span>
              </button>
              <a
                href={`/packages#${slug}`}
                aria-label={`View ${meta.shortTitle} Packages`}
                onMouseEnter={() => void PackagesPageLazy.preload().catch(() => {})}
                onFocus={() => void PackagesPageLazy.preload().catch(() => {})}
                onClick={(e) => {
                  if (
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    e.button !== 0
                  ) {
                    return;
                  }
                  e.preventDefault();
                  navigate('/packages', slug);
                }}
                className="inline-flex items-center justify-center gap-2 h-11 sm:h-auto px-5 sm:py-3 rounded-xl sm:rounded-lg border border-white/30 hover:border-white/60 hover:bg-white/10 text-white font-medium text-sm transition-all active:scale-[0.98] whitespace-nowrap"
              >
                <span>View Packages</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              {slug === 'ngo-growth' && (
                <a
                  href="#csr-donor-desk"
                  className="inline-flex items-center justify-center h-11 sm:h-auto px-5 sm:py-3 rounded-xl sm:rounded-lg border border-[#F0C466]/50 bg-[#C8921F]/15 hover:bg-[#C8921F]/25 text-[#F0C466] font-semibold text-sm transition-all active:scale-[0.98]"
                >
                  CSR Companies &amp; Donors Desk
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_256px] xl:grid-cols-[minmax(0,1fr)_272px] gap-6 lg:gap-8 items-start">
        <aside className="order-first lg:order-last lg:sticky lg:top-28">
          <TableOfContents
            containerRef={verticalContentRef}
            contentKey={`${slug}:${selectedSubCategory}:${searchQuery}:${filteredServices.length}`}
            title="On This Page"
          />
        </aside>

        <div ref={verticalContentRef} className="min-w-0 space-y-8 sm:space-y-10">
          {/* About This Vertical */}
          <section className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 items-start">
            <FadeInUp className="xl:col-span-7 space-y-3 sm:space-y-4">
              <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                Practice Overview · India Advisory Desk
              </p>
              <h2 className="text-xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug">
                How TiyaSo Advisory Delivers {meta.shortTitle}
              </h2>
              <p className="text-[13.5px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {meta.aboutPractice}
              </p>
              {meta.quickAnswer && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    Service Summary at a Glance
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {meta.quickAnswer}
                  </p>
                </div>
              )}
            </FadeInUp>
            <FadeInUp
              delay={0.08}
              className="xl:col-span-5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div className="space-y-2.5 sm:space-y-3">
                <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                  Core Engagement Pillars
                </h3>
                <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-slate-700 dark:text-slate-300">
                  {meta.highlights.map((hl) => (
                    <li key={hl} className="flex items-start gap-2.5">
                      <span className="text-[#C8921F] font-bold" aria-hidden="true">
                        —
                      </span>
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {meta.idealFor && meta.idealFor.length > 0 && (
                <div className="pt-3.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                    Who This Advisory Practice Serves
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {meta.idealFor.map((audience) => (
                      <li key={audience}>· {audience}</li>
                    ))}
                  </ul>
                </div>
              )}
            </FadeInUp>
          </section>

          {/* Statutory Compliance Note (Election Campaign Vertical) */}
          {meta.complianceNote && (
            <section>
              <div className="p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800/70 flex items-start gap-3">
                <ShieldAlert
                  className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                  {meta.complianceNote}
                </p>
              </div>
            </section>
          )}

          {/* Complete Vertical Services Directory */}
          <section className="space-y-5 sm:space-y-8">
        <FadeInUp className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-4">
          <div className="space-y-1 sm:space-y-1.5">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
              Complete Catalog · {filteredServices.length} of{' '}
              {verticalServices.length} Services Shown
            </p>
            <h2 className="text-xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug">
              {meta.title} — Full Service List
            </h2>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="vertical-service-search" className="sr-only">
              Search services in {meta.title}
            </label>
            <input
              id="vertical-service-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search within ${meta.shortTitle}...`}
              className="w-full h-11 sm:h-10 pl-9 pr-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-[#0F1B33] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
            />
          </div>
        </FadeInUp>

        {/* Sub-category filter tabs */}
        {subCategories.length > 1 && (
          <div className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl sm:rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedSubCategory('all')}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedSubCategory === 'all'
                  ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({verticalServices.length})
            </button>
            {subCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedSubCategory(cat)}
                className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedSubCategory === cat
                    ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Grouped Services List */}
        {groupedServices.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No services match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="space-y-8 sm:space-y-10">
            {groupedServices.map(([groupTitle, items]) => (
              <div key={groupTitle} className="space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white font-sans">
                    {groupTitle}
                  </h3>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {items.length} services
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                  {items.map((svc, idx) => (
                    <FadeInUp
                      key={svc.id}
                      delay={getStaggerDelay(idx % 6, 0.04, 0.2)}
                      distance={16}
                      className="p-4 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] sm:text-xs font-mono text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                          {String(svc.number).padStart(2, '0')}
                        </div>
                        <h4 className="text-[14.5px] sm:text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                          {svc.title}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {svc.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openBookingModal({
                            vertical: slug,
                            serviceTitle: svc.title,
                          })
                        }
                        className="self-start min-h-[38px] sm:min-h-0 px-3 sm:px-0 rounded-lg sm:rounded-none bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] sm:hover:underline active:scale-95 transition-transform"
                      >
                        Request Service →
                      </button>
                    </FadeInUp>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Vertical-Specific Client Testimonials & Social Proof Carousel (Deferred off LCP) */}
      <div className="cv-auto rounded-2xl overflow-x-clip border border-slate-200 dark:border-slate-800">
        <Suspense fallback={<TestimonialCarouselSkeleton />}>
          <TestimonialCarousel vertical={slug} />
        </Suspense>
      </div>

      {/* Dynamic Vertical FAQ Accordion & Schema.org FAQPage JSON-LD */}
      <div className="cv-auto rounded-2xl overflow-x-clip border border-slate-200 dark:border-slate-800">
        <VerticalFaqSection slug={slug} />
      </div>

      {/* Contextual Internal Linking: Related Guides & Companion Verticals */}
      <section className="cv-auto space-y-6">
        <FadeInUp className="space-y-1.5">
          <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
            Related Advisory Guides &amp; Practices
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0B2559] dark:text-white">
            Explore Related {meta.shortTitle} Insights &amp; Companion Verticals
          </h2>
        </FadeInUp>

        <div
          data-toc-ignore="true"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {blogPosts
            .filter((p) => p.published && p.relatedVertical === slug)
            .slice(0, 1)
            .map((post) => (
              <FadeInUp key={post.id} delay={0} className="flex">
                <a
                  href={`/blog/${post.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/blog/${post.slug}` as RoutePath);
                  }}
                  className="w-full p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[#A37010] dark:text-[#E0A82E]">
                      Featured Playbook · {post.readTimeMinutes} min read
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#0B2559] dark:text-white leading-snug font-sans">
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    <span>Read Full {meta.shortTitle} Guide</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>
              </FadeInUp>
            ))}

          {(meta.relatedVerticals ?? []).map((relSlug, relIdx) => {
            const rel = VERTICALS[relSlug];
            if (!rel) return null;
            return (
              <FadeInUp
                key={rel.slug}
                delay={getStaggerDelay(relIdx + 1, 0.08)}
                className="flex"
              >
                <a
                  href={`/services/${rel.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/services/${rel.slug}` as RoutePath);
                  }}
                  className="w-full p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-[#A37010] dark:text-[#E0A82E]">
                      Vertical {rel.indexLabel} · {rel.keyMetricValue} Services
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#0B2559] dark:text-white leading-snug font-sans">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {rel.tagline}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    <span>Explore {rel.shortTitle} Consulting</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>
              </FadeInUp>
            );
          })}
        </div>
      </section>

      {/* Dedicated Corporate CSR Companies & Institutional Donors Desk (NGO Growth Vertical) */}
      {slug === 'ngo-growth' && (
        <section
          id="csr-donor-desk"
          className="cv-auto rounded-2xl bg-slate-100/80 dark:bg-[#091429] border border-slate-200 dark:border-slate-800 p-5 sm:p-8"
        >
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 sm:gap-8 items-start">
            <FadeInUp className="xl:col-span-5 space-y-4 sm:space-y-5">
              <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                Corporate CSR &amp; Philanthropy Desk
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug">
                Partner With Us — CSR Companies &amp; Institutional Donors
              </h2>
              <p className="text-[13.5px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Whether you are fulfilling a Section 135 corporate CSR mandate,
                allocating foundation grants, or funding high-impact grassroots
                programs, our desk connects you with compliance-verified NGO
                implementation partners across India.
              </p>

              <div className="pt-2 space-y-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                  What Our CSR &amp; Donor Desk Delivers
                </h3>
                <ul className="space-y-2.5 text-[13px] sm:text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#C8921F] font-bold" aria-hidden="true">
                      —
                    </span>
                    <span>
                      Pre-vetted NGO partners with active MCA CSR-1, 12A, 80G,
                      and Darpan compliance dossiers.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#C8921F] font-bold" aria-hidden="true">
                      —
                    </span>
                    <span>
                      Schedule VII project design, budget governance, and
                      district-level implementation supervision.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[#C8921F] font-bold" aria-hidden="true">
                      —
                    </span>
                    <span>
                      Quarterly utilization certificates, baseline/endline
                      audits, and board-ready impact reporting.
                    </span>
                  </li>
                </ul>
              </div>
            </FadeInUp>

            <FadeInUp
              delay={0.08}
              className="xl:col-span-7 bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8"
            >
              <div className="mb-5">
                <h3 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
                  CSR &amp; Donor Inquiry Form
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Share your thematic focus, target geography, and indicative
                  allocation. Our CSR partnership lead responds within one
                  business day.
                </p>
              </div>
              <CsrDonorInquiryForm idPrefix="ngo-csr-donor" />
            </FadeInUp>
          </div>
        </section>
      )}

      {/* Dedicated Vertical Enquiry Form & Contact Section */}
      <section
        id="vertical-enquiry"
        className="cv-auto rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 p-5 sm:p-8"
      >
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 sm:gap-8">
          <FadeInUp className="xl:col-span-5 space-y-4 sm:space-y-5">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              Dedicated Vertical Desk
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug">
              Speak With Our {meta.shortTitle} Advisory Team
            </h2>
            <p className="text-[13.5px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Submit your project scope, location, or compliance requirements
              below. A specialist consultant will respond with a tailored proposal
              and fee structure.
            </p>
            <div className="space-y-2.5 sm:space-y-3 pt-1 text-[13px] sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C8921F] mt-0.5 shrink-0" />
                <span>{siteConfig.officeAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#C8921F] shrink-0" />
                <a
                  href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="tabular-nums hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                >
                  {siteConfig.contactPhone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#C8921F] shrink-0" />
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="hover:text-[#0B2559] dark:hover:text-[#E0A82E] break-all"
                >
                  {siteConfig.contactEmail}
                </a>
              </div>
              {(() => {
                const waUrl = buildWhatsAppUrl(
                  siteConfig.whatsappNumber || siteConfig.contactPhone,
                  `Hello TiyaSo Advisory, I would like to discuss ${meta.title} services.`
                );
                if (!waUrl) return null;
                return (
                  <div className="pt-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline py-1"
                    >
                      <MessageCircle className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
                      <span>Chat on WhatsApp About {meta.shortTitle}</span>
                    </a>
                  </div>
                );
              })()}
            </div>
          </FadeInUp>

          <FadeInUp
            delay={0.08}
            className="xl:col-span-7 bg-slate-50 dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8"
          >
            {submittedNotice ? (
              <div data-toc-ignore="true" className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                      Vertical Enquiry Submitted
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {submittedNotice}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittedNotice(null)}
                  className="h-11 sm:h-auto px-4 py-2 text-xs font-semibold rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]"
                >
                  Submit Another Enquiry
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleEnquirySubmit}
                noValidate
                className="space-y-3.5 sm:space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label
                      htmlFor="vert-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Your Name *
                    </label>
                    <input
                      id="vert-name"
                      type="text"
                      value={name}
                      aria-invalid={Boolean(errors.name)}
                      onChange={(e) => handleEnquiryFieldChange('name', e.target.value, setName)}
                      onBlur={() => handleEnquiryFieldBlur('name', name)}
                      className={`w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${enquiryBorderClass('name', name)}`}
                    />
                    {errors.name && (
                      <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vert-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Email Address *
                    </label>
                    <input
                      id="vert-email"
                      type="email"
                      value={email}
                      aria-invalid={Boolean(errors.email)}
                      onChange={(e) => handleEnquiryFieldChange('email', e.target.value, setEmail)}
                      onBlur={() => handleEnquiryFieldBlur('email', email)}
                      className={`w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${enquiryBorderClass('email', email)}`}
                    />
                    {errors.email && (
                      <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label
                      htmlFor="vert-phone"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Phone Number
                    </label>
                    <input
                      id="vert-phone"
                      type="tel"
                      value={phone}
                      aria-invalid={Boolean(errors.phone)}
                      onChange={(e) => handleEnquiryFieldChange('phone', e.target.value, setPhone)}
                      onBlur={() => handleEnquiryFieldBlur('phone', phone)}
                      className={`w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${enquiryBorderClass('phone', phone)}`}
                    />
                    {errors.phone && (
                      <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vert-subject"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Subject *
                    </label>
                    <input
                      id="vert-subject"
                      type="text"
                      value={subject}
                      aria-invalid={Boolean(errors.subject)}
                      onChange={(e) => handleEnquiryFieldChange('subject', e.target.value, setSubject)}
                      onBlur={() => handleEnquiryFieldBlur('subject', subject)}
                      className={`w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${enquiryBorderClass('subject', subject)}`}
                    />
                    {errors.subject && (
                      <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                        {errors.subject}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vert-message"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Requirement Details *
                  </label>
                  <textarea
                    id="vert-message"
                    rows={4}
                    value={message}
                    aria-invalid={Boolean(errors.message)}
                    onChange={(e) => handleEnquiryFieldChange('message', e.target.value, setMessage)}
                    onBlur={() => handleEnquiryFieldBlur('message', message)}
                    placeholder={`Describe the ${meta.shortTitle} services you need...`}
                    className={`w-full px-3 py-2.5 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${enquiryBorderClass('message', message)}`}
                  />
                  {errors.message && (
                    <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto h-12 sm:h-auto px-6 py-2.5 rounded-xl sm:rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-all active:scale-[0.98]"
                >
                  Submit {meta.shortTitle} Enquiry
                </button>
              </form>
            )}
          </FadeInUp>
        </div>
      </section>
        </div>
      </div>
    </div>
  );
}
