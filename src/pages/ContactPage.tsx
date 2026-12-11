import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { CsrDonorInquiryForm } from '../components/CsrDonorInquiryForm';
import { FadeInUp } from '../components/MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICAL_LIST } from '../data/catalog';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import {
  type ContactInquiryField,
  validateContactInquiryField,
  validateContactInquiryWithZod,
} from '../utils/enquirySchemas';
import { buildWhatsAppUrl } from '../utils/seo';

export function ContactPage() {
  const { siteConfig, submitInquiry, openBookingModal } = useAdvisory();
  const { t, getVerticalCopy } = useLanguage();
  const whatsappHref = buildWhatsAppUrl(
    siteConfig.whatsappNumber || siteConfig.contactPhone,
    `Hello ${siteConfig.brandName}, I would like to inquire about your advisory services.`
  );

  const [activeDesk, setActiveDesk] = useState<'general' | 'csr-donor'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#csr-donor'
      ? 'csr-donor'
      : 'general'
  );

  useEffect(() => {
    const syncHashTab = () => {
      if (window.location.hash === '#csr-donor') {
        setActiveDesk('csr-donor');
      }
    };
    syncHashTab();
    window.addEventListener('hashchange', syncHashTab);
    return () => window.removeEventListener('hashchange', syncHashTab);
  }, []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vertical, setVertical] = useState('business-growth');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Partial<Record<ContactInquiryField, boolean>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const deskTablistRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const deskTabs: Array<'general' | 'csr-donor'> = ['general', 'csr-donor'];
  const handleDeskTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const result = resolveRovingIndex({
      key: e.key,
      currentIndex: idx,
      count: deskTabs.length,
      orientation: 'horizontal',
    });
    if (!result.handled) return;
    e.preventDefault();
    setActiveDesk(deskTabs[result.nextIndex]);
    focusChildBySelector(deskTablistRef.current, '[role="tab"]', result.nextIndex);
  };

  const liveValidation = useMemo(
    () =>
      validateContactInquiryWithZod({
        name,
        email,
        phone,
        vertical,
        subject,
        message,
      }),
    [name, email, phone, vertical, subject, message]
  );

  const activeErrorCount = Object.keys(errors).length;

  const validateField = (field: ContactInquiryField, value: string) => {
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

  const handleFieldChange = (
    field: ContactInquiryField,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);
    if (submitError) setSubmitError(null);
    // Validate in real time as the user types (once any character is entered or field was touched)
    if (touched[field] || errors[field] || value.length > 0) {
      if (!touched[field]) {
        setTouched((prev) => ({ ...prev, [field]: true }));
      }
      validateField(field, value);
    }
  };

  const handleFieldBlur = (field: ContactInquiryField, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateField(field, value);
  };

  const isFieldValid = (field: ContactInquiryField, value: string) => {
    if (errors[field]) return false;
    if (!touched[field]) return false;
    return value.trim().length > 0;
  };

  const borderStateClass = (field: ContactInquiryField, value: string) => {
    if (errors[field]) {
      return 'border-rose-500 dark:border-rose-500 focus:border-rose-500';
    }
    if (isFieldValid(field, value)) {
      return 'border-emerald-500/80 dark:border-emerald-500/70 focus:border-emerald-600';
    }
    return 'border-slate-300 dark:border-slate-700 focus:border-[#C8921F]';
  };

  const focusFirstInvalidField = (fieldErrors: Record<string, string>) => {
    const order: Array<[ContactInquiryField, React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>]> = [
      ['name', nameRef],
      ['email', emailRef],
      ['phone', phoneRef],
      ['subject', subjectRef],
      ['message', messageRef],
    ];
    for (const [key, ref] of order) {
      if (fieldErrors[key] && ref.current) {
        ref.current.focus();
        break;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const parsed = validateContactInquiryWithZod({
      name,
      email,
      phone,
      vertical,
      subject,
      message,
    });
    if (!parsed.success || !parsed.data) {
      setSubmitAttempted(true);
      setTouched({
        name: true,
        email: true,
        phone: true,
        vertical: true,
        subject: true,
        message: true,
      });
      setErrors(parsed.errors);
      focusFirstInvalidField(parsed.errors);
      return;
    }

    setSubmitting(true);
    try {
      const { notification } = await submitInquiry({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        vertical: parsed.data.vertical,
        subject: parsed.data.subject,
        message: parsed.data.message,
      });
      setConfirmation(
        `Message delivered to TiyaSo Advisory Consultation. An automated confirmation email has been sent to ${notification.recipientEmail}.`
      );
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      setTouched({});
      setErrors({});
      setSubmitAttempted(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to send your inquiry right now. Please try again or reach us via phone/WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      <section
        data-testid="contact-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                {t('contact.eyebrow', { brand: siteConfig.brandName })}
              </p>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                {t('contact.heading')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl line-clamp-2">
                {t('contact.description')}
              </p>
            </div>

            {/* Single-line direct actions across mobile & desktop */}
            <div
              data-testid="contact-hero-actions"
              className="grid grid-cols-3 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-2.5 shrink-0"
            >
              <a
                href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                className="h-10 sm:h-11 px-2.5 sm:px-4 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t('contact.callDesk')}</span>
              </a>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 sm:h-11 px-2.5 sm:px-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                  <span>{t('contact.whatsapp')}</span>
                </a>
              )}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="h-10 sm:h-11 px-2.5 sm:px-4 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t('contact.emailUs')}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10">
        {/* Live Admin-Editable Contact Info */}
        <FadeInUp className="lg:col-span-5 space-y-5 sm:space-y-6">
          <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8 space-y-5 sm:space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
                {t('contact.hqHeading')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {siteConfig.poweredBy}
              </p>
            </div>

            <div className="space-y-3.5 sm:space-y-4 text-[13px] sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C8921F] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('contact.registeredOffice')}
                  </div>
                  <p className="mt-0.5">{siteConfig.officeAddress}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C8921F] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('contact.helpline')}
                  </div>
                  <a
                    href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                    className="block mt-0.5 tabular-nums hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                  >
                    {siteConfig.contactPhone}
                  </a>
                  {siteConfig.whatsappNumber &&
                    siteConfig.whatsappNumber !== siteConfig.contactPhone && (
                      <p className="text-xs text-slate-500 tabular-nums">
                        {t('contact.whatsapp')}: {siteConfig.whatsappNumber}
                      </p>
                    )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#C8921F] mt-1 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('contact.officialEmail')}
                  </div>
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="block mt-0.5 break-all hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                  >
                    {siteConfig.contactEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#C8921F] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('contact.hours')}
                  </div>
                  <p className="mt-0.5">{siteConfig.workingHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe2 className="w-4 h-4 text-[#C8921F] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t('contact.regionalDesks')}
                  </div>
                  <p className="mt-0.5">{siteConfig.regionalOffices}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="w-full h-12 sm:h-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl sm:rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-all active:scale-[0.98]"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>{t('contact.bookVideoCall')}</span>
              </button>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 sm:h-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl sm:rounded-lg border border-emerald-600/30 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-sm font-semibold transition-all active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('contact.whatsappDesk')}</span>
                </a>
              )}
            </div>
          </div>
          <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('contact.csrBoxEyebrow')}</span>
            </div>
            <h3 className="text-base font-semibold text-[#0B2559] dark:text-white">
              {t('contact.csrBoxHeading')}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('contact.csrBoxDesc')}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveDesk('csr-donor');
                const target = document.getElementById('csr-donor');
                target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline"
            >
              <span>{t('contact.csrBoxCta')}</span>
            </button>
          </div>
        </FadeInUp>

        {/* Contact & CSR/Donor Forms */}
        <FadeInUp
          delay={0.08}
          className="lg:col-span-7 bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8"
        >
          <div id="csr-donor" className="scroll-mt-24">
            <div
              ref={deskTablistRef}
              role="tablist"
              aria-label="Inquiry desk selector"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mb-6"
            >
              <button
                id="contact-tab-general"
                type="button"
                role="tab"
                aria-selected={activeDesk === 'general'}
                aria-controls="contact-panel-general"
                tabIndex={activeDesk === 'general' ? 0 : -1}
                onClick={() => setActiveDesk('general')}
                onKeyDown={(e) => handleDeskTabKeyDown(e, 0)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  activeDesk === 'general'
                    ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('contact.tabGeneral')}
              </button>
              <button
                id="contact-tab-csr-donor"
                type="button"
                role="tab"
                aria-selected={activeDesk === 'csr-donor'}
                aria-controls="contact-panel-csr-donor"
                tabIndex={activeDesk === 'csr-donor' ? 0 : -1}
                onClick={() => setActiveDesk('csr-donor')}
                onKeyDown={(e) => handleDeskTabKeyDown(e, 1)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  activeDesk === 'csr-donor'
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t('contact.tabCsr')}
              </button>
            </div>
          </div>

          {activeDesk === 'csr-donor' ? (
            <div
              id="contact-panel-csr-donor"
              role="tabpanel"
              aria-labelledby="contact-tab-csr-donor"
            >
              <h2 className="text-xl sm:text-2xl font-semibold text-[#0B2559] dark:text-white mb-1.5 sm:mb-2">
                {t('contact.csrHeading')}
              </h2>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 mb-5 sm:mb-6">
                {t('contact.csrDesc')}
              </p>
              <CsrDonorInquiryForm embedded idPrefix="contact-csr-donor" />
            </div>
          ) : (
            <div
              id="contact-panel-general"
              role="tabpanel"
              aria-labelledby="contact-tab-general"
            >
              <h2 className="text-xl sm:text-2xl font-semibold text-[#0B2559] dark:text-white mb-1.5 sm:mb-2">
                {t('contact.sendMessageHeading')}
              </h2>
              <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 mb-5 sm:mb-6">
                {t('contact.sendMessageDesc')}
              </p>

          {confirmation ? (
            <div
              role="status"
              aria-live="polite"
              className="p-5 sm:p-6 rounded-2xl sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Inquiry Logged Successfully
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {confirmation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="h-11 sm:h-auto px-4 py-2 text-xs font-semibold rounded-xl sm:rounded-lg bg-[#0B2559] text-white"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
              {submitAttempted && activeErrorCount > 0 && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      Please review {activeErrorCount}{' '}
                      {activeErrorCount === 1 ? 'highlighted field' : 'highlighted fields'} before sending.
                    </p>
                  </div>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Full Name *
                  </label>
                  <div className="relative">
                    <input
                      ref={nameRef}
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      value={name}
                      required
                      aria-required="true"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      onChange={(e) => handleFieldChange('name', e.target.value, setName)}
                      onBlur={() => handleFieldBlur('name', name)}
                      placeholder="Your full name"
                      className={`w-full h-11 sm:h-10 pl-3 pr-9 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${borderStateClass('name', name)}`}
                    />
                    {errors.name ? (
                      <AlertCircle
                        className="w-4 h-4 text-rose-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : isFieldValid('name', name) ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      role="alert"
                      className="text-xs text-rose-600 dark:text-rose-400 mt-1"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Email Address *
                  </label>
                  <div className="relative">
                    <input
                      ref={emailRef}
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      maxLength={160}
                      value={email}
                      required
                      aria-required="true"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
                      onBlur={() => handleFieldBlur('email', email)}
                      placeholder="name@company.in"
                      className={`w-full h-11 sm:h-10 pl-3 pr-9 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${borderStateClass('email', email)}`}
                    />
                    {errors.email ? (
                      <AlertCircle
                        className="w-4 h-4 text-rose-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : isFieldValid('email', email) ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      role="alert"
                      className="text-xs text-rose-600 dark:text-rose-400 mt-1"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Phone Number <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={phoneRef}
                      id="contact-phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={24}
                      value={phone}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                      onChange={(e) => handleFieldChange('phone', e.target.value, setPhone)}
                      onBlur={() => handleFieldBlur('phone', phone)}
                      placeholder="+91 98110 00000"
                      className={`w-full h-11 sm:h-10 pl-3 pr-9 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${borderStateClass('phone', phone)}`}
                    />
                    {errors.phone ? (
                      <AlertCircle
                        className="w-4 h-4 text-rose-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : isFieldValid('phone', phone) ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  {errors.phone && (
                    <p
                      id="contact-phone-error"
                      role="alert"
                      className="text-xs text-rose-600 dark:text-rose-400 mt-1"
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-vertical"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Advisory Vertical
                  </label>
                  <select
                    id="contact-vertical"
                    value={vertical}
                    aria-invalid={Boolean(errors.vertical)}
                    onChange={(e) => handleFieldChange('vertical', e.target.value, setVertical)}
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#C8921F]"
                  >
                    {VERTICAL_LIST.map((v) => (
                      <option key={v.slug} value={v.slug}>
                        {v.indexLabel}. {getVerticalCopy(v.slug).title}
                      </option>
                    ))}
                    <option value="general">{t('contact.tabGeneral')}</option>
                  </select>
                  {errors.vertical && (
                    <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      {errors.vertical}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Subject *
                  </label>
                  <span className="text-[11px] tabular-nums text-slate-400">
                    {subject.trim().length} / 180
                  </span>
                </div>
                <div className="relative">
                  <input
                    ref={subjectRef}
                    id="contact-subject"
                    type="text"
                    maxLength={180}
                    value={subject}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                    onChange={(e) => handleFieldChange('subject', e.target.value, setSubject)}
                    onBlur={() => handleFieldBlur('subject', subject)}
                    placeholder="How can our advisory desk assist?"
                    className={`w-full h-11 sm:h-10 pl-3 pr-9 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${borderStateClass('subject', subject)}`}
                  />
                  {errors.subject ? (
                    <AlertCircle
                      className="w-4 h-4 text-rose-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  ) : isFieldValid('subject', subject) ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
                {errors.subject && (
                  <p
                    id="contact-subject-error"
                    role="alert"
                    className="text-xs text-rose-600 dark:text-rose-400 mt-1"
                  >
                    {errors.subject}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Message *
                  </label>
                  <span
                    className={`text-[11px] tabular-nums ${
                      message.trim().length > 0 && message.trim().length < 10
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {message.trim().length < 10 && message.trim().length > 0
                      ? `${10 - message.trim().length} more chars · `
                      : ''}
                    {message.trim().length} / 2,000
                  </span>
                </div>
                <textarea
                  ref={messageRef}
                  id="contact-message"
                  rows={5}
                  maxLength={2000}
                  value={message}
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  onChange={(e) => handleFieldChange('message', e.target.value, setMessage)}
                  onBlur={() => handleFieldBlur('message', message)}
                  placeholder="Include your city, preferred timeline, and key requirements..."
                  className={`w-full px-3 py-2.5 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors ${borderStateClass('message', message)}`}
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    role="alert"
                    className="text-xs text-rose-600 dark:text-rose-400 mt-1"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full sm:w-auto h-12 sm:h-auto px-6 py-2.5 rounded-xl sm:rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 ${
                    liveValidation.success
                      ? 'bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229]'
                      : 'bg-[#0B2559]/90 hover:bg-[#123375] dark:bg-[#C8921F]/90 dark:hover:bg-[#E0A82E] text-white dark:text-[#061229]'
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Sending Inquiry...</span>
                    </>
                  ) : (
                    <span>{t('contact.sendInquiry')}</span>
                  )}
                </button>
                {liveValidation.success && (
                  <span
                    role="status"
                    aria-live="polite"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>All required fields look good</span>
                  </span>
                )}
              </div>
            </form>
          )}
            </div>
          )}
        </FadeInUp>
      </section>
    </div>
  );
}
