import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import {
  CSR_BUDGET_BANDS,
  CSR_DONOR_TYPES,
  CSR_FOCUS_AREAS,
  type CsrBudgetBand,
  type CsrDonorInquiryField,
  type CsrDonorType,
  type CsrFocusArea,
  validateCsrDonorInquiryField,
  validateCsrDonorInquiryWithZod,
} from '../utils/enquirySchemas';

interface CsrDonorInquiryFormProps {
  /** Compact mode when embedded inside a parent card (e.g. Contact page tab). */
  embedded?: boolean;
  /** Unique HTML id prefix so multiple instances never clash in the DOM. */
  idPrefix?: string;
}

export function CsrDonorInquiryForm({
  embedded = false,
  idPrefix = 'csr-donor',
}: CsrDonorInquiryFormProps) {
  const { submitCsrDonorInquiry } = useAdvisory();

  const [organizationName, setOrganizationName] = useState('');
  const [donorType, setDonorType] = useState<CsrDonorType>(CSR_DONOR_TYPES[0]);
  const [contactName, setContactName] = useState('');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [geography, setGeography] = useState('');
  const [focusArea, setFocusArea] = useState<CsrFocusArea>(CSR_FOCUS_AREAS[0]);
  const [budgetBand, setBudgetBand] = useState<CsrBudgetBand>(CSR_BUDGET_BANDS[1]);
  const [registrationOrTimeline, setRegistrationOrTimeline] = useState('');
  const [objectives, setObjectives] = useState('');

  const [touched, setTouched] = useState<
    Partial<Record<CsrDonorInquiryField, boolean>>
  >({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    recipientEmail: string;
    organizationName: string;
  } | null>(null);

  const validateField = (field: CsrDonorInquiryField, value: string) => {
    const issue = validateCsrDonorInquiryField(field, value);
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
    field: CsrDonorInquiryField,
    value: string,
    setter: (v: string) => void
  ) => {
    setter(value);
    if (submitError) setSubmitError(null);
    if (touched[field] || errors[field]) {
      validateField(field, value);
    }
  };

  const handleFieldBlur = (field: CsrDonorInquiryField, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateField(field, value);
  };

  const borderStateClass = (field: CsrDonorInquiryField, value: string) => {
    if (errors[field]) {
      return 'border-rose-500 dark:border-rose-500 focus:border-rose-500';
    }
    if (touched[field] && value.trim()) {
      return 'border-emerald-500/80 dark:border-emerald-500/70 focus:border-emerald-600';
    }
    return 'border-slate-300 dark:border-slate-700 focus:border-[#C8921F]';
  };

  const inputBaseClass = embedded
    ? 'w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors'
    : 'w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors';

  const textareaBaseClass = embedded
    ? 'w-full px-3 py-2.5 text-base sm:text-sm rounded-xl sm:rounded-lg bg-slate-50 dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors'
    : 'w-full px-3 py-2.5 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border text-slate-900 dark:text-white focus:outline-none transition-colors';

  const resetForm = () => {
    setOrganizationName('');
    setDonorType(CSR_DONOR_TYPES[0]);
    setContactName('');
    setDesignation('');
    setEmail('');
    setPhone('');
    setGeography('');
    setFocusArea(CSR_FOCUS_AREAS[0]);
    setBudgetBand(CSR_BUDGET_BANDS[1]);
    setRegistrationOrTimeline('');
    setObjectives('');
    setTouched({});
    setErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const draft = {
      organizationName,
      donorType,
      contactName,
      designation,
      email,
      phone,
      geography,
      focusArea,
      budgetBand,
      registrationOrTimeline,
      objectives,
    };

    const parsed = validateCsrDonorInquiryWithZod(draft);
    if (!parsed.success || !parsed.data) {
      setTouched({
        organizationName: true,
        donorType: true,
        contactName: true,
        designation: true,
        email: true,
        phone: true,
        geography: true,
        focusArea: true,
        budgetBand: true,
        registrationOrTimeline: true,
        objectives: true,
      });
      setErrors(parsed.errors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitCsrDonorInquiry(parsed.data);
      setConfirmation({
        referenceCode: result.referenceCode,
        recipientEmail: result.notification.recipientEmail,
        organizationName: parsed.data.organizationName,
      });
      resetForm();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your inquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="p-5 sm:p-6 rounded-2xl sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-4">
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              CSR &amp; Donor Partnership Inquiry Logged
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Thank you for connecting on behalf of{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {confirmation.organizationName}
              </span>
              . Our Corporate CSR &amp; Institutional Donors Desk has recorded
              your brief under reference{' '}
              <span className="font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                {confirmation.referenceCode}
              </span>{' '}
              and dispatched an automated acknowledgement to{' '}
              <span className="font-medium break-all">
                {confirmation.recipientEmail}
              </span>
              .
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              A senior CSR partnership advisor will follow up within one working
              day with vetted NGO partner profiles, compliance dossiers, or an
              advisory proposal.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmation(null)}
          className="h-11 sm:h-auto px-4 py-2 text-xs font-semibold rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]"
        >
          Submit Another CSR / Donor Inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        {/* Organization / Company Name */}
        <div>
          <label
            htmlFor={`${idPrefix}-org`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Company / Foundation / Donor Name *
          </label>
          <input
            id={`${idPrefix}-org`}
            type="text"
            value={organizationName}
            aria-invalid={Boolean(errors.organizationName)}
            onChange={(e) =>
              handleFieldChange(
                'organizationName',
                e.target.value,
                setOrganizationName
              )
            }
            onBlur={() => handleFieldBlur('organizationName', organizationName)}
            placeholder="e.g. Bharat Infra Ltd. or Navjeevan Foundation"
            className={`${inputBaseClass} ${borderStateClass('organizationName', organizationName)}`}
          />
          {errors.organizationName && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.organizationName}
            </p>
          )}
        </div>

        {/* Donor / Entity Type */}
        <div>
          <label
            htmlFor={`${idPrefix}-donor-type`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Entity / Donor Category *
          </label>
          <select
            id={`${idPrefix}-donor-type`}
            value={donorType}
            onChange={(e) => setDonorType(e.target.value as CsrDonorType)}
            className={`${inputBaseClass} border-slate-300 dark:border-slate-700 focus:border-[#C8921F]`}
          >
            {CSR_DONOR_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Contact Person Name */}
        <div>
          <label
            htmlFor={`${idPrefix}-contact`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Contact Person Full Name *
          </label>
          <input
            id={`${idPrefix}-contact`}
            type="text"
            value={contactName}
            aria-invalid={Boolean(errors.contactName)}
            onChange={(e) =>
              handleFieldChange('contactName', e.target.value, setContactName)
            }
            onBlur={() => handleFieldBlur('contactName', contactName)}
            placeholder="Full name of CSR lead or donor representative"
            className={`${inputBaseClass} ${borderStateClass('contactName', contactName)}`}
          />
          {errors.contactName && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.contactName}
            </p>
          )}
        </div>

        {/* Designation / Role */}
        <div>
          <label
            htmlFor={`${idPrefix}-designation`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Designation / Role
          </label>
          <input
            id={`${idPrefix}-designation`}
            type="text"
            value={designation}
            aria-invalid={Boolean(errors.designation)}
            onChange={(e) =>
              handleFieldChange('designation', e.target.value, setDesignation)
            }
            onBlur={() => handleFieldBlur('designation', designation)}
            placeholder="e.g. Head of CSR, Program Manager, Trustee"
            className={`${inputBaseClass} ${borderStateClass('designation', designation)}`}
          />
          {errors.designation && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.designation}
            </p>
          )}
        </div>

        {/* Official Email */}
        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Official Email Address *
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(e) =>
              handleFieldChange('email', e.target.value, setEmail)
            }
            onBlur={() => handleFieldBlur('email', email)}
            placeholder="csr@company.in"
            className={`${inputBaseClass} ${borderStateClass('email', email)}`}
          />
          {errors.email && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.email}
            </p>
          )}
        </div>

        {/* Direct Phone / WhatsApp */}
        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Direct Phone / WhatsApp *
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            value={phone}
            aria-invalid={Boolean(errors.phone)}
            onChange={(e) =>
              handleFieldChange('phone', e.target.value, setPhone)
            }
            onBlur={() => handleFieldBlur('phone', phone)}
            placeholder="+91 98110 00000"
            className={`${inputBaseClass} ${borderStateClass('phone', phone)}`}
          />
          {errors.phone && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.phone}
            </p>
          )}
        </div>

        {/* Target Geography / City */}
        <div>
          <label
            htmlFor={`${idPrefix}-geography`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            City / Target Project Geography *
          </label>
          <input
            id={`${idPrefix}-geography`}
            type="text"
            value={geography}
            aria-invalid={Boolean(errors.geography)}
            onChange={(e) =>
              handleFieldChange('geography', e.target.value, setGeography)
            }
            onBlur={() => handleFieldBlur('geography', geography)}
            placeholder="e.g. Delhi NCR, Maharashtra, or Pan-India"
            className={`${inputBaseClass} ${borderStateClass('geography', geography)}`}
          />
          {errors.geography && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.geography}
            </p>
          )}
        </div>

        {/* Schedule VII Focus Area */}
        <div>
          <label
            htmlFor={`${idPrefix}-focus`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Schedule VII Focus Area *
          </label>
          <select
            id={`${idPrefix}-focus`}
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value as CsrFocusArea)}
            className={`${inputBaseClass} border-slate-300 dark:border-slate-700 focus:border-[#C8921F]`}
          >
            {CSR_FOCUS_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        {/* Indicative CSR / Grant Allocation */}
        <div>
          <label
            htmlFor={`${idPrefix}-budget`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Indicative CSR / Grant Allocation *
          </label>
          <select
            id={`${idPrefix}-budget`}
            value={budgetBand}
            onChange={(e) => setBudgetBand(e.target.value as CsrBudgetBand)}
            className={`${inputBaseClass} border-slate-300 dark:border-slate-700 focus:border-[#C8921F]`}
          >
            {CSR_BUDGET_BANDS.map((band) => (
              <option key={band} value={band}>
                {band}
              </option>
            ))}
          </select>
        </div>

        {/* CIN / CSR Policy Cycle or Timeline */}
        <div>
          <label
            htmlFor={`${idPrefix}-timeline`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            CIN / Financial Year or Timeline (Optional)
          </label>
          <input
            id={`${idPrefix}-timeline`}
            type="text"
            value={registrationOrTimeline}
            aria-invalid={Boolean(errors.registrationOrTimeline)}
            onChange={(e) =>
              handleFieldChange(
                'registrationOrTimeline',
                e.target.value,
                setRegistrationOrTimeline
              )
            }
            onBlur={() =>
              handleFieldBlur('registrationOrTimeline', registrationOrTimeline)
            }
            placeholder="e.g. FY 2026–27 Q2 or Company CIN"
            className={`${inputBaseClass} ${borderStateClass('registrationOrTimeline', registrationOrTimeline)}`}
          />
          {errors.registrationOrTimeline && (
            <p
              role="alert"
              className="text-xs text-rose-600 dark:text-rose-400 mt-1"
            >
              {errors.registrationOrTimeline}
            </p>
          )}
        </div>
      </div>

      {/* Partnership Objectives & Project Brief */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label
            htmlFor={`${idPrefix}-objectives`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            CSR Mandate, Partner Requirements &amp; Objectives *
          </label>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
            {objectives.length}/1600
          </span>
        </div>
        <textarea
          id={`${idPrefix}-objectives`}
          rows={4}
          value={objectives}
          aria-invalid={Boolean(errors.objectives)}
          onChange={(e) =>
            handleFieldChange('objectives', e.target.value, setObjectives)
          }
          onBlur={() => handleFieldBlur('objectives', objectives)}
          placeholder="Tell us whether you are looking for CSR-1/12A/80G vetted NGO implementation partners, turnkey Schedule VII program design, due diligence, or third-party impact assessment..."
          className={`${textareaBaseClass} ${borderStateClass('objectives', objectives)}`}
        />
        {errors.objectives && (
          <p
            role="alert"
            className="text-xs text-rose-600 dark:text-rose-400 mt-1"
          >
            {errors.objectives}
          </p>
        )}
      </div>

      {submitError && (
        <p
          role="alert"
          className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg px-3 py-2"
        >
          {submitError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto h-12 sm:h-auto px-6 py-2.5 rounded-xl sm:rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? 'Submitting CSR Inquiry…' : 'Submit CSR & Donor Inquiry'}
        </button>

        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck
            className="w-3.5 h-3.5 text-[#C8921F] shrink-0"
            aria-hidden="true"
          />
          <span>
            Confidential corporate desk · CSR-1, 12A &amp; 80G vetted partner network
          </span>
        </p>
      </div>
    </form>
  );
}
