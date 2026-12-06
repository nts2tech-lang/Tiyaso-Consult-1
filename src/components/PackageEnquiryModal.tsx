import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useDialogA11y } from '../hooks/useDialogA11y';
import type { AdvisoryPackage, PackageEnquiry } from '../types/advisory';
import {
  type PackageEnquiryField,
  validatePackageEnquiryField,
  validatePackageEnquiryWithZod,
} from '../utils/enquirySchemas';
import { formatPackagePrice } from '../utils/packages';
import { buildWhatsAppUrl } from '../utils/seo';

interface PackageEnquiryModalProps {
  pkg: AdvisoryPackage | null;
  categoryName: string;
  onClose: () => void;
}

export function PackageEnquiryModal({
  pkg,
  categoryName,
  onClose,
}: PackageEnquiryModalProps) {
  const { siteConfig, submitPackageEnquiry } = useAdvisory();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Partial<Record<PackageEnquiryField, boolean>>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<PackageEnquiry | null>(null);

  useEffect(() => {
    if (!pkg) return;
    setTouched({});
    setErrors({});
    setSubmitError(null);
    setConfirmed(null);
    setMessage(
      `I am interested in the ${pkg.name} under ${categoryName}. Please share scope details and next steps.`
    );
  }, [pkg, categoryName]);

  const validateSingleField = (field: PackageEnquiryField, value: string) => {
    const issue = validatePackageEnquiryField(field, value);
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
    field: PackageEnquiryField,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);
    if (touched[field] || errors[field]) {
      validateSingleField(field, value);
    }
  };

  const handleFieldBlur = (field: PackageEnquiryField, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateSingleField(field, value);
  };

  const fieldInputClass = (field: PackageEnquiryField, value: string) => {
    const hasError = Boolean(errors[field]);
    const isValid = Boolean(touched[field] && !hasError && value.trim());
    if (hasError) {
      return 'border-rose-500 dark:border-rose-500 focus:border-rose-500';
    }
    if (isValid) {
      return 'border-emerald-500/80 dark:border-emerald-500/70 focus:border-emerald-600';
    }
    return 'border-slate-300 dark:border-slate-700 focus:border-[#C8921F]';
  };

  const dialogContainerRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: Boolean(pkg),
    onClose,
    containerRef: dialogContainerRef,
  });

  if (!pkg) return null;

  const priceDisplay = formatPackagePrice(pkg);
  const waUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber || siteConfig.contactPhone,
    `Hello TiyaSo Advisory Consultation, I would like to enquire about the ${pkg.name} (${categoryName} · ${priceDisplay.primaryLabel}).${
      fullName ? ` Name: ${fullName}.` : ''
    }${city ? ` City: ${city}.` : ''}`
  );
  const telHref = `tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsed = validatePackageEnquiryWithZod({
      fullName,
      phone,
      email,
      city,
      message,
    });
    if (!parsed.success || !parsed.data) {
      setTouched({
        fullName: true,
        phone: true,
        email: true,
        city: true,
        message: true,
      });
      setErrors(parsed.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const { enquiry } = await submitPackageEnquiry({
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        city: parsed.data.city,
        categoryId: pkg.categoryId,
        categoryName,
        packageId: pkg.id,
        packageName: pkg.name,
        packagePriceLabel: priceDisplay.primaryLabel,
        message: parsed.data.message,
      });
      setConfirmed(enquiry);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not submit your enquiry. Please try again or contact us via WhatsApp or phone.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-enquiry-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogContainerRef}
        tabIndex={-1}
        className="w-full sm:max-w-xl max-h-[92dvh] bg-white dark:bg-[#0F1B33] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#061229] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-800">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E8BA4C]">
              Package Consultation Enquiry
            </div>
            <h2
              id="package-enquiry-title"
              className="text-lg font-semibold text-white mt-0.5"
            >
              {confirmed ? 'Enquiry Confirmed' : 'Request Package Proposal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close package enquiry modal"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5">
          {confirmed ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#0B2559] dark:text-white">
                  Thank you, {confirmed.fullName}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Your enquiry for <strong>{confirmed.packageName}</strong> has been logged with our {confirmed.categoryName} advisory desk.
                </p>
              </div>
              <div className="inline-block px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200">
                Reference ID: <strong>{confirmed.referenceCode}</strong>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                An acknowledgement has been queued for {confirmed.email}. For immediate assistance, connect with our advisory desk directly below.
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Continue on WhatsApp</span>
                  </a>
                )}
                <a
                  href={telHref}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call {siteConfig.contactPhone}</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Prefilled Selected Package Fields */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="pkgenq-category"
                    className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1"
                  >
                    Selected Category
                  </label>
                  <input
                    id="pkgenq-category"
                    type="text"
                    readOnly
                    value={categoryName}
                    className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pkgenq-package"
                    className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1"
                  >
                    Selected Package
                  </label>
                  <input
                    id="pkgenq-package"
                    type="text"
                    readOnly
                    value={pkg.name}
                    className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B2559] dark:text-[#E8BA4C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pkgenq-price"
                    className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1"
                  >
                    Selected Price
                  </label>
                  <input
                    id="pkgenq-price"
                    type="text"
                    readOnly
                    value={priceDisplay.primaryLabel}
                    className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="pkgenq-fullname"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pkgenq-fullname"
                    type="text"
                    required
                    aria-required="true"
                    value={fullName}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'pkgenq-fullname-error' : undefined}
                    onChange={(e) => handleFieldChange('fullName', e.target.value, setFullName)}
                    onBlur={() => handleFieldBlur('fullName', fullName)}
                    placeholder="e.g. Rajesh Verma"
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none transition-colors ${fieldInputClass('fullName', fullName)}`}
                  />
                  {errors.fullName && (
                    <p id="pkgenq-fullname-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pkgenq-phone"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Phone / WhatsApp Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pkgenq-phone"
                    type="tel"
                    required
                    aria-required="true"
                    value={phone}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'pkgenq-phone-error' : undefined}
                    onChange={(e) => handleFieldChange('phone', e.target.value, setPhone)}
                    onBlur={() => handleFieldBlur('phone', phone)}
                    placeholder="+91 98110 XXXXX"
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none transition-colors ${fieldInputClass('phone', phone)}`}
                  />
                  {errors.phone && (
                    <p id="pkgenq-phone-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pkgenq-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pkgenq-email"
                    type="email"
                    required
                    aria-required="true"
                    value={email}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'pkgenq-email-error' : undefined}
                    onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
                    onBlur={() => handleFieldBlur('email', email)}
                    placeholder="name@organization.in"
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none transition-colors ${fieldInputClass('email', email)}`}
                  />
                  {errors.email && (
                    <p id="pkgenq-email-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pkgenq-city"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    City / State <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pkgenq-city"
                    type="text"
                    required
                    aria-required="true"
                    value={city}
                    aria-invalid={Boolean(errors.city)}
                    aria-describedby={errors.city ? 'pkgenq-city-error' : undefined}
                    onChange={(e) => handleFieldChange('city', e.target.value, setCity)}
                    onBlur={() => handleFieldBlur('city', city)}
                    placeholder="e.g. Noida, UP"
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none transition-colors ${fieldInputClass('city', city)}`}
                  />
                  {errors.city && (
                    <p id="pkgenq-city-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {errors.city}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pkgenq-message"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Requirement Details <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="pkgenq-message"
                  rows={3}
                  required
                  aria-required="true"
                  value={message}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'pkgenq-message-error' : undefined}
                  onChange={(e) => handleFieldChange('message', e.target.value, setMessage)}
                  onBlur={() => handleFieldBlur('message', message)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none transition-colors ${fieldInputClass('message', message)}`}
                />
                {errors.message && (
                  <p id="pkgenq-message-error" role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
                </button>

                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-4 py-2.5 rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>WhatsApp Enquiry</span>
                  </a>
                )}

                <a
                  href={telHref}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call Now</span>
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
