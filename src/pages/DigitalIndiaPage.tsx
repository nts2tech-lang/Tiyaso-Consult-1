import { useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Maximize2,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import {
  DIGITAL_INDIA_PROCESS_STEPS,
  DIGITAL_INDIA_SETUPS,
  type DigitalIndiaSetupItem,
} from '../data/digitalIndiaSetups';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { buildWhatsAppUrl } from '../utils/seo';

export function DigitalIndiaPage() {
  const { openBookingModal, siteConfig, navigate } = useAdvisory();
  const { isHindi } = useLanguage();
  const [activeLightbox, setActiveLightbox] =
    useState<DigitalIndiaSetupItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const lightboxRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: activeLightbox !== null,
    onClose: () => setActiveLightbox(null),
    containerRef: lightboxRef,
  });

  const waBasePhone = siteConfig.whatsappNumber || siteConfig.contactPhone;

  const scrollToSetup = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      {/* Compact Hero — aligned with About Us, Shop, Packages, Blog & Contact Us */}
      <section
        data-testid="digital-india-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                {isHindi
                  ? 'हमारी सेवाएँ · डिजिटल इंडिया · कम्पलीट सेटअप'
                  : 'Our Services · Digital India · With Complete Setup'}
              </p>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                {isHindi
                  ? 'डिजिटल इंडिया — कम्पलीट टर्नकी सेटअप'
                  : 'Digital India — Complete Turnkey Setup'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                {isHindi
                  ? 'डिजिटल क्लासरूम, वीडियो कॉन्फ्रेंस रूम, ऑनलाइन टीचिंग स्टूडियो, डिजिटल एडवरटाइजिंग बोर्ड, 3D बिल्डिंग पैनल और बल्क कंप्यूटर लैब का सम्पूर्ण सेटअप।'
                  : 'Smart classrooms, video conference rooms, creator studios, digital ad boards, 3D building panels, and bulk computer lab setups—supplied and installed end to end.'}
              </p>
            </div>

            <div
              data-testid="digital-india-hero-actions"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0"
            >
              <button
                type="button"
                onClick={() =>
                  openBookingModal({
                    vertical: 'business-growth',
                    serviceTitle: 'Digital India — Complete Setup Consultation',
                  })
                }
                data-testid="digital-india-hero-quote-btn"
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{isHindi ? 'फ्री साइट सर्वे' : 'Book Site Survey'}</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSetup('setup-solutions')}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isHindi ? '6 सेटअप देखें' : 'View 6 Setups'}</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick-Jump Numbered Setup Bar */}
      <nav
        aria-label="Digital India setup solutions"
        className="sticky top-14 lg:top-16 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 sm:gap-2 py-2">
            {DIGITAL_INDIA_SETUPS.map((setup) => (
              <button
                key={setup.id}
                type="button"
                onClick={() => scrollToSetup(setup.id)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="font-mono text-[11px] font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                  {setup.number}
                </span>
                <span>{setup.shortLabel}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* 5 Numbered Complete Turnkey Setup Sections */}
      <section
        id="setup-solutions"
        aria-labelledby="digital-india-setups-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14 space-y-8 sm:space-y-12"
      >
        <div className="max-w-3xl space-y-1.5">
          <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
            {isHindi
              ? 'कम्पलीट सेटअप के साथ 6 समाधान'
              : 'Six Turnkey Infrastructure Solutions'}
          </p>
          <h2
            id="digital-india-setups-heading"
            className="font-serif text-2xl sm:text-3xl text-[#0B2559] dark:text-white leading-tight text-balance"
          >
            {isHindi
              ? 'उपकरण, इंस्टॉलेशन और ट्रेनिंग — सब कुछ एक जगह'
              : 'Hardware, installation, integration & training under one roof'}
          </h2>
        </div>

        <div className="space-y-8 sm:space-y-10">
          {DIGITAL_INDIA_SETUPS.map((setup, idx) => {
            const isEven = idx % 2 === 1;
            const waUrl = buildWhatsAppUrl(waBasePhone, setup.whatsappMessage);
            const hasImageError = Boolean(failedImages[setup.id]);

            return (
              <FadeInUp
                key={setup.id}
                delay={getStaggerDelay(idx % 3, 0.05, 0.15)}
                distance={18}
              >
                <article
                  id={setup.id}
                  data-testid={`digital-india-${setup.id}`}
                  className="scroll-mt-32 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  {/* Image Panel */}
                  <div
                    className={`lg:col-span-6 relative flex flex-col justify-center ${
                      setup.imageFit === 'contain'
                        ? 'bg-slate-100 dark:bg-[#0C172B] p-3 sm:p-4'
                        : 'bg-slate-100 dark:bg-slate-900'
                    } ${isEven ? 'lg:order-2' : 'lg:order-1'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveLightbox(setup)}
                      aria-label={`View full image for ${setup.number}. ${setup.title}`}
                      className="group relative block w-full h-full min-h-[220px] sm:min-h-[300px] lg:min-h-full aspect-[16/10] lg:aspect-auto overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8921F] cursor-pointer"
                    >
                      {hasImageError ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                          <span className="font-mono text-2xl font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                            {setup.number}
                          </span>
                          <p className="mt-2 text-sm font-semibold text-[#0B2559] dark:text-white">
                            {setup.title}
                          </p>
                        </div>
                      ) : (
                        <img
                          src={setup.image}
                          alt={setup.imageAlt}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [setup.id]: true,
                            }))
                          }
                          className={`w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.02] ${
                            setup.imageFit === 'contain'
                              ? 'object-contain rounded-lg'
                              : 'object-cover object-center'
                          }`}
                        />
                      )}

                      <span className="sr-only">Click to enlarge setup photo</span>
                      {!hasImageError && (
                        <span
                          aria-hidden="true"
                          className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#061229]/80 text-white text-[11px] font-medium backdrop-blur-sm opacity-95 group-hover:opacity-100 transition-opacity"
                        >
                          <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Zoom</span>
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Content Panel */}
                  <div
                    className={`lg:col-span-6 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-5 ${
                      isEven ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                          {setup.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0B2559] dark:text-slate-200">
                          With Complete Setup
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{setup.shortLabel}</span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-serif text-xl sm:text-2xl text-[#0B2559] dark:text-white leading-snug text-balance">
                          {setup.number}. {setup.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] font-medium text-[#A37010] dark:text-[#E0A82E]">
                          {setup.hindiSubtitle}
                        </p>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {setup.description}
                      </p>

                      {/* Included Setup List */}
                      <div className="pt-2 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {isHindi
                            ? 'कम्पलीट सेटअप में शामिल'
                            : "What's included in complete setup"}
                        </div>
                        <ul className="grid grid-cols-1 gap-2">
                          {setup.whatsIncluded.map((point) => (
                            <li
                              key={point}
                              className="flex items-start gap-2.5 text-[13px] text-slate-700 dark:text-slate-300 leading-snug"
                            >
                              <Check
                                className="w-4 h-4 text-[#A37010] dark:text-[#E0A82E] mt-0.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Clean Unboxed Ideal For Line */}
                      <p className="pt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {isHindi ? 'उपयुक्त: ' : 'Ideal for: '}
                        </span>
                        {setup.idealFor.join(' · ')}
                      </p>
                    </div>

                    {/* Action Controls */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          openBookingModal({
                            vertical: 'business-growth',
                            serviceTitle: `${setup.number}. ${setup.title} (Complete Setup)`,
                          })
                        }
                        className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#0B2559] hover:bg-[#123370] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isHindi ? 'कोटेशन मांगें' : 'Request Setup Quote'}
                        </span>
                      </button>

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-[#C8921F] text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <MessageCircle
                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {isHindi ? 'व्हाट्सऐप पूछताछ' : 'WhatsApp Inquiry'}
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </FadeInUp>
            );
          })}
        </div>
      </section>

      {/* 3-Step Turnkey Delivery Process */}
      <section
        aria-labelledby="digital-india-process-heading"
        className="bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800 py-10 sm:py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {isHindi ? 'कैसे काम करता है' : 'How Turnkey Delivery Works'}
            </p>
            <h2
              id="digital-india-process-heading"
              className="font-serif text-2xl sm:text-3xl text-[#0B2559] dark:text-white leading-tight"
            >
              {isHindi
                ? 'सर्वे से लेकर लाइव हैंडओवर तक 3 सरल चरण'
                : 'From site survey to live handover in 3 steps'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {DIGITAL_INDIA_PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-2"
              >
                <span className="font-mono text-sm font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white leading-snug">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Conversion Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="rounded-2xl bg-[#061229] text-white border border-slate-800 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-[#E0A82E]">
              Pan-India Installation &amp; Advisory
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl leading-tight text-balance">
              {isHindi
                ? 'अपने स्कूल, ऑफिस, कंप्यूटर लैब या बिल्डिंग के लिए कम्पलीट सेटअप बुक करें'
                : 'Planning a smart classroom, computer lab, studio, conference room, or 3D panel?'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isHindi
                ? 'साइट साइज़ और बजट के अनुसार कस्टम कोटेशन और तकनीकी सलाह प्राप्त करें।'
                : 'Share your room size or building dimensions for a tailored hardware BOQ, layout plan, and turnkey installation estimate.'}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  vertical: 'business-growth',
                  serviceTitle: 'Digital India — Complete Setup BOQ & Site Survey',
                })
              }
              className="h-11 px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isHindi ? 'कंसल्टेशन बुक करें' : 'Schedule Survey'}</span>
            </button>
            <a
              href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
              className="h-11 px-5 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{siteConfig.contactPhone}</span>
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Looking for Play School setup, NGO CSR, or Business consulting packages?
          </span>
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              navigate('/services');
            }}
            className="inline-flex items-center gap-1 font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Browse All Services</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Fullscreen Image Lightbox Modal */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
          role="presentation"
          onClick={() => setActiveLightbox(null)}
        >
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeLightbox.number}. ${activeLightbox.title}`}
            data-testid="digital-india-lightbox"
            className="relative w-full max-w-6xl rounded-2xl bg-[#0B1528] border border-slate-700 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-slate-800">
              <div className="min-w-0">
                <p className="text-xs font-mono font-semibold text-[#E0A82E] tabular-nums">
                  {activeLightbox.number} · With Complete Setup
                </p>
                <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                  {activeLightbox.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLightbox(null)}
                aria-label="Close image preview"
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-2 sm:p-3 bg-[#061229] flex items-center justify-center max-h-[85vh]">
              <img
                src={activeLightbox.image}
                alt={activeLightbox.imageAlt}
                referrerPolicy="no-referrer"
                className="max-h-[80vh] w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
