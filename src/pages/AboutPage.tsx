import { ArrowRight, Calendar, Globe2, Lock, ShieldCheck } from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { IMG_HQ, VERTICAL_LIST } from '../data/catalog';
import type { RoutePath } from '../types/advisory';

export function AboutPage() {
  const { navigate, openBookingModal, siteConfig, services } = useAdvisory();
  const { t, getVerticalCopy } = useLanguage();

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      <section className="bg-[#061229] text-white py-8 sm:py-14 lg:py-20 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-3.5 sm:space-y-5">
            <p className="text-[11px] sm:text-xs font-semibold text-[#E0A82E]">
              {t('nav.about')} · {siteConfig.brandName} · {siteConfig.poweredBy}
            </p>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-snug sm:leading-tight">
              {t('about.heading')}
            </h1>
            <p className="text-[13.5px] sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {t('about.description')}
            </p>
            <div className="pt-1 sm:pt-2 grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="h-12 sm:h-auto px-6 py-3 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm transition-all active:scale-[0.98]"
              >
                {t('about.scheduleCall')}
              </button>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/services');
                }}
                className="h-11 sm:h-auto inline-flex items-center justify-center px-5 py-3 rounded-xl sm:rounded-lg border border-white/30 hover:bg-white/10 text-white font-medium text-sm transition-all active:scale-[0.98]"
              >
                {t('about.browseServices', {
                  count: services.filter((s) => s.active).length,
                })}
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/15">
            <ResponsiveImage
              src={IMG_HQ}
              alt="TiyaSo Advisory Consultation executive headquarters reception in India"
              fallbackTitle="Tiyaso Pvt Ltd Headquarters"
              preset="split-feature"
              priority
              width={1200}
              height={896}
              className="w-full h-full object-cover min-h-[200px] sm:min-h-[280px]"
            />
          </div>
        </div>
      </section>

      {/* Methodology */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-6 sm:space-y-10">
        <FadeInUp className="max-w-2xl space-y-1.5 sm:space-y-2">
          <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
            {t('about.methodologyEyebrow')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white">
            {t('about.methodologyHeading')}
          </h2>
        </FadeInUp>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {[
            {
              step: '01',
              title: 'Diagnostic & Feasibility',
              desc: 'Market sizing, statutory eligibility audits, catchment scoring, or constituency baseline surveys before capital is committed.',
            },
            {
              step: '02',
              title: 'Documentation & Structuring',
              desc: 'Bankable project reports, 12A/80G/CSR-1 filings, franchise manuals, Montessori blueprints, and compliant campaign plans.',
            },
            {
              step: '03',
              title: 'Execution & Launch',
              desc: 'Interior supervision, ERP and CRM deployment, digital outreach, donor submissions, and war-room coordination.',
            },
            {
              step: '04',
              title: 'Governance & Scale',
              desc: 'Ongoing compliance filings, utilization reporting, KPI tracking, and multi-location expansion reviews.',
            },
          ].map((item, idx) => (
            <FadeInUp
              key={item.step}
              delay={getStaggerDelay(idx, 0.07)}
              className="p-4 sm:p-6 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-2 sm:space-y-3"
            >
              <div className="text-[11px] sm:text-xs font-mono font-semibold text-[#A37010] dark:text-[#E0A82E]">
                Stage {item.step}
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white font-sans">
                {item.title}
              </h3>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.desc}
              </p>
            </FadeInUp>
          ))}
        </div>
      </section>

      {/* Governance, Encryption & GDPR */}
      <section className="bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800 py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-10">
          <FadeInUp className="max-w-2xl space-y-1.5 sm:space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {t('about.securityEyebrow')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white">
              {t('about.securityHeading')}
            </h2>
          </FadeInUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-6">
            <FadeInUp
              delay={0}
              className="p-4 sm:p-6 rounded-2xl sm:rounded-xl bg-slate-50 dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-2.5 sm:space-y-3"
            >
              <Lock className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 dark:text-white">
                End-to-End AES-256-GCM Encryption
              </h3>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Sensitive client intake details and encrypted cloud backup
                snapshots are protected with AES-256-GCM and SHA-256 checksum
                verification.
              </p>
            </FadeInUp>

            <FadeInUp
              delay={0.08}
              className="p-4 sm:p-6 rounded-2xl sm:rounded-xl bg-slate-50 dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-2.5 sm:space-y-3"
            >
              <ShieldCheck className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 dark:text-white">
                MFA &amp; Role-Based Access Control
              </h3>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Administrative workflows enforce TOTP multi-factor verification,
                strict RBAC permission boundaries, and immutable audit trails.
              </p>
            </FadeInUp>

            <FadeInUp
              delay={0.16}
              className="p-4 sm:p-6 rounded-2xl sm:rounded-xl bg-slate-50 dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-2.5 sm:space-y-3"
            >
              <Globe2 className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 dark:text-white">
                Multi-Region Low-Latency Architecture
              </h3>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Cloud-backed infrastructure with GDPR consent enforcement,
                exportable compliance logs, and regional advisory desks across{' '}
                {siteConfig.regionalOffices}.
              </p>
            </FadeInUp>
          </div>
        </div>
      </section>

      {/* Verticals Navigation Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <FadeInUp>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0B2559] dark:text-white mb-5 sm:mb-6">
            {t('about.exploreVerticals')}
          </h2>
        </FadeInUp>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {VERTICAL_LIST.map((v, idx) => {
            const target = `/services/${v.slug}` as RoutePath;
            const localizedVertical = getVerticalCopy(v.slug);
            return (
              <FadeInUp
                key={v.slug}
                delay={getStaggerDelay(idx, 0.06)}
                className="flex"
              >
                <article className="group w-full p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] text-left transition-colors flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] sm:text-xs font-mono text-[#A37010] dark:text-[#E0A82E]">
                      {v.indexLabel}
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      <a
                        href={target}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(target);
                        }}
                        className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8921F] rounded-xs"
                      >
                        <span className="sm:hidden">{localizedVertical.shortTitle}</span>
                        <span className="hidden sm:inline">{localizedVertical.title}</span>
                      </a>
                    </h3>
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
      </section>
    </div>
  );
}
