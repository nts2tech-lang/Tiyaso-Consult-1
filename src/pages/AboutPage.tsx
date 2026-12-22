import { ArrowRight, Calendar, Globe2, Lock, Quote, ShieldCheck } from 'lucide-react';
import { Image } from '../components/Image';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICAL_LIST } from '../data/catalog';
import type { RoutePath } from '../types/advisory';

const DIRECTOR_PORTRAIT_PATH =
  '/assets/aistudio/Yellow_and_Black_Simple_Professional_LinkedIn_Profile_Picture_70f207c9.png';

export function AboutPage() {
  const { navigate, openBookingModal, siteConfig, services } = useAdvisory();
  const { t, getVerticalCopy } = useLanguage();

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      <section
        data-testid="about-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                {t('nav.about')} · {siteConfig.brandName}
              </p>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                {t('about.heading')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                {t('about.description')}
              </p>
            </div>

            <div
              data-testid="about-hero-actions"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0"
            >
              <button
                type="button"
                onClick={() => openBookingModal()}
                data-testid="about-hero-book-btn"
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t('about.scheduleCall')}</span>
              </button>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/services');
                }}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <span>
                  {t('about.browseServices', {
                    count: services.filter((s) => s.active).length,
                  })}
                </span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Director's Message */}
      <section
        aria-labelledby="director-message-heading"
        className="bg-white dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800 py-10 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Director Portrait & Credentials */}
            <FadeInUp className="lg:col-span-4">
              <figure className="rounded-2xl overflow-hidden bg-slate-50 dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 shadow-sm max-w-sm mx-auto lg:max-w-none">
                <div className="aspect-square w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                  <Image
                    src={DIRECTOR_PORTRAIT_PATH}
                    alt="Sudama (Ankit), Director of TiyaSo Advisory Consultation and Tiyaso Pvt Ltd"
                    width={640}
                    height={640}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <figcaption className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white font-sans">
                    Sudama (Ankit)
                  </div>
                  <div className="text-xs sm:text-[13px] font-semibold text-[#A37010] dark:text-[#E0A82E]">
                    Director · Tiyaso Pvt Ltd
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 pt-0.5 tabular-nums">
                    CIN: U70200DC2026PTC472567
                  </div>
                </figcaption>
              </figure>
            </FadeInUp>

            {/* Editorial Message Body */}
            <FadeInUp delay={0.08} className="lg:col-span-8 space-y-5 sm:space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                  Leadership Desk · Director&apos;s Message
                </p>
                <h2
                  id="director-message-heading"
                  className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug"
                >
                  Building Institutions With Clarity, Compliance, and Purpose
                </h2>
              </div>

              <blockquote className="relative pl-4 sm:pl-5 border-l-2 border-[#C8921F] text-[15px] sm:text-base font-medium text-[#0B2559] dark:text-slate-100 leading-relaxed">
                <Quote
                  className="w-4 h-4 text-[#C8921F] mb-1.5"
                  aria-hidden="true"
                />
                “Every enduring enterprise, school, public movement, or social-impact
                organization begins with a bold vision—yet lasting success depends on
                disciplined execution, transparent compliance, and the right strategic
                guidance at the right time.”
              </blockquote>

              <div className="space-y-4 text-[13.5px] sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  When we established <strong className="font-semibold text-slate-900 dark:text-white">TiyaSo Advisory Consultation</strong> under{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">Tiyaso Pvt Ltd</strong>, our purpose was clear: to replace fragmented,
                  uncertain consulting with one dependable institution that founders,
                  educators, public leaders, and nonprofit trustees across India can trust.
                  Whether an entrepreneur is registering a company and navigating GST, ITR,
                  MCA, or ISO compliance, a founder is building a child-safe Montessori play
                  school, a leadership team is planning a disciplined election campaign, or an
                  NGO is preparing 12A, 80G, CSR-1, and grant proposals—every mandate receives
                  our full professional ownership.
                </p>
                <p>
                  We believe genuine advisory goes far beyond completing paperwork. It means
                  listening deeply to ground realities, designing transparent financial and
                  regulatory roadmaps, and standing with our clients from initial concept
                  through sustainable growth and governance.
                </p>
                <p>
                  On behalf of the entire Tiyaso Pvt Ltd family, I sincerely thank our
                  clients, partners, and well-wishers for their continued trust. Together, we
                  remain committed to empowering ambitious visions across India with
                  integrity, precision, and measurable impact.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white">
                    Sudama (Ankit)
                  </div>
                  <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Director, TiyaSo Advisory Consultation · Powered by Tiyaso Pvt Ltd
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openBookingModal()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Connect With Our Advisory Desk</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </FadeInUp>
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

        <FadeInUp delay={0.28} className="mt-3 sm:mt-4">
          <article className="group w-full p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] sm:text-xs font-mono text-[#A37010] dark:text-[#E0A82E]">
                05 · With Complete Setup · 6 Turnkey Solutions
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug">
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
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href="/services/digital-india"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/services/digital-india');
                }}
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Explore</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() =>
                  openBookingModal({
                    vertical: 'business-growth',
                    serviceTitle: 'Digital India — Complete Setup Consultation',
                  })
                }
                aria-label="Book Site Survey for Digital India"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-[11px] sm:text-xs transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Book Now</span>
              </button>
            </div>
          </article>
        </FadeInUp>
      </section>
    </div>
  );
}
