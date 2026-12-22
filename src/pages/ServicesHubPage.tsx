import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Search } from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { ReadTimeBadge } from '../components/ReadTimeBadge';
import { ServicesDirectorySkeleton } from '../components/ServicesHubSkeleton';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICAL_LIST } from '../data/catalog';
import type { RoutePath, VerticalSlug } from '../types/advisory';
import { estimateReadTime } from '../utils/readTime';

function getInitialSearchQuery(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('q') || '').trim();
  } catch {
    return '';
  }
}

export function ServicesHubPage() {
  const { services, servicesLoading, navigate, openBookingModal } = useAdvisory();
  const { t, getVerticalCopy } = useLanguage();
  const [selectedVertical, setSelectedVertical] = useState<'all' | VerticalSlug>(
    'all'
  );
  const [query, setQuery] = useState<string>(getInitialSearchQuery);

  useEffect(() => {
    const onPop = () => setQuery(getInitialSearchQuery());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (!s.active) return false;
      if (selectedVertical !== 'all' && s.vertical !== selectedVertical) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        (s.subCategory && s.subCategory.toLowerCase().includes(q))
      );
    });
  }, [services, selectedVertical, query]);

  const activeServices = useMemo(
    () => services.filter((s) => s.active),
    [services]
  );

  const hubReadTime = useMemo(() => {
    const segments: Array<string | undefined> = [
      t('services.eyebrow'),
      t('services.heading'),
      t('services.description', { count: activeServices.length }),
    ];
    for (const v of VERTICAL_LIST) {
      const copy = getVerticalCopy(v.slug);
      segments.push(copy.shortTitle, copy.tagline);
    }
    for (const svc of activeServices) {
      segments.push(svc.subCategory, svc.title, svc.summary);
    }
    return estimateReadTime(segments);
  }, [activeServices, getVerticalCopy, t]);

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      <section className="bg-[#061229] text-white py-8 sm:py-14 lg:py-18 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold text-[#E0A82E]">
              {t('services.eyebrow')}
            </p>
            <ReadTimeBadge estimate={hubReadTime} tone="hero" />
          </div>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-snug sm:leading-tight max-w-3xl">
            {t('services.heading')}
          </h1>
          <p className="text-[13px] sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('services.description', {
              count: activeServices.length,
            })}
          </p>
        </div>
      </section>

      {/* Direct Vertical Cards & Services Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
        {servicesLoading && services.length === 0 ? (
          <ServicesDirectorySkeleton />
        ) : (
          <>
        <h2 className="sr-only">Browse Advisory Verticals</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7 sm:mb-12">
          {VERTICAL_LIST.map((v, idx) => {
            const count = services.filter(
              (s) => s.vertical === v.slug && s.active
            ).length;
            const localizedVertical = getVerticalCopy(v.slug);
            const target = `/services/${v.slug}` as RoutePath;
            return (
              <FadeInUp
                key={v.slug}
                delay={getStaggerDelay(idx, 0.06)}
                className="flex"
              >
                <article className="group relative w-full text-left p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] sm:text-xs font-mono text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                      {v.indexLabel} · {t('home.servicesCount', { count })}
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#0B2559] dark:text-white leading-snug">
                      <a
                        href={target}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(target);
                        }}
                        className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8921F] rounded-xs"
                      >
                        {localizedVertical.shortTitle}
                      </a>
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {localizedVertical.tagline}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                    <a
                      href={target}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(target);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => openBookingModal({ vertical: v.slug })}
                      aria-label={`Book Now for ${localizedVertical.shortTitle}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-[11px] sm:text-xs sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 sm:group-focus-within:opacity-100 sm:group-focus-within:translate-y-0 transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2559]"
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Book Now</span>
                    </button>
                  </div>
                </article>
              </FadeInUp>
            );
          })}
        </div>

        {/* Featured Digital India Turnkey Setup Card */}
        <article className="mb-7 sm:mb-12 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5 min-w-0">
            <div className="text-[11px] sm:text-xs font-mono text-[#A37010] dark:text-[#E0A82E] tabular-nums">
              05 · With Complete Setup · 6 Turnkey Solutions
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white leading-snug">
              <a
                href="/services/digital-india"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/services/digital-india');
                }}
                className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8921F] rounded-xs"
              >
                Digital India — Classroom, Studio, Conference, Bulk PC Lab &amp; 3D Panel Setup
              </a>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              End-to-end hardware supply, networking, mounting, acoustic &amp; lighting setup, cabling, and training for schools, colleges, coaching institutes, offices, training centers, creators, and commercial buildings.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <a
              href="/services/digital-india"
              onClick={(e) => {
                e.preventDefault();
                navigate('/services/digital-india');
              }}
              className="h-10 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123370] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore Digital India</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  vertical: 'business-growth',
                  serviceTitle: 'Digital India — Complete Setup Consultation',
                })
              }
              className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-[#C8921F] text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Book Site Survey</span>
            </button>
          </div>
        </article>

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl sm:rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedVertical('all')}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedVertical === 'all'
                  ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('services.allCount', {
                count: services.filter((s) => s.active).length,
              })}
            </button>
            {VERTICAL_LIST.map((v) => (
              <button
                key={v.slug}
                type="button"
                onClick={() => setSelectedVertical(v.slug)}
                className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedVertical === v.slug
                    ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {v.indexLabel}. {getVerticalCopy(v.slug).shortTitle}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="services-hub-search" className="sr-only">
              {t('services.filterPlaceholder')}
            </label>
            <input
              id="services-hub-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('services.filterPlaceholder')}
              className="w-full h-11 sm:h-10 pl-9 pr-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-[#0F1B33] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
            />
          </div>
        </div>

        {/* Service Rows */}
        <h2 className="sr-only">Consulting Services Directory</h2>
        {filtered.length === 0 ? (
          <div className="py-12 sm:py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            {t('services.empty')}
          </div>
        ) : (
          <div className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filtered.map((svc, idx) => {
              const verticalCopy = getVerticalCopy(svc.vertical);
              const verticalHref = `/services/${svc.vertical}` as RoutePath;
              return (
                <FadeInUp
                  as="article"
                  key={svc.id}
                  delay={getStaggerDelay(idx % 6, 0.04, 0.2)}
                  distance={16}
                  className="p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3.5 sm:gap-4"
                >
                  <div className="space-y-1 sm:space-y-1.5">
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-[#A37010] dark:text-[#E0A82E]">
                        {String(svc.number).padStart(2, '0')}
                      </span>
                      <span> · {verticalCopy.shortTitle}</span>
                      {svc.subCategory && <span> · {svc.subCategory}</span>}
                    </div>
                    <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 dark:text-white font-sans leading-snug">
                      {svc.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {svc.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <a
                      href={verticalHref}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(verticalHref);
                      }}
                      className="min-h-[38px] sm:min-h-0 inline-flex items-center px-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                    >
                      {t('services.detailsSuffix', {
                        name: verticalCopy.shortTitle,
                      })}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({
                          vertical: svc.vertical,
                          serviceTitle: svc.title,
                        })
                      }
                      className="min-h-[38px] sm:min-h-0 px-3 sm:px-0 rounded-lg sm:rounded-none bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] sm:hover:underline active:scale-95 transition-transform"
                    >
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('nav.bookConsultation')}</span>
                    </button>
                  </div>
                </FadeInUp>
              );
            })}
          </div>
        )}
          </>
        )}
      </section>
    </div>
  );
}
