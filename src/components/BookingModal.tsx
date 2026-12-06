import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Lock, Mail, X } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { TIME_SLOTS, VERTICAL_LIST } from '../data/catalog';
import { useDialogA11y } from '../hooks/useDialogA11y';
import type { Appointment, EmailNotification, VerticalSlug } from '../types/advisory';
import { validateAppointmentInput } from '../utils/validators';

export function BookingModal() {
  const {
    bookingOpen,
    bookingPrefill,
    closeBookingModal,
    services,
    bookAppointment,
  } = useAdvisory();

  const defaultDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  }, []);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [vertical, setVertical] = useState<VerticalSlug>('business-growth');
  const [serviceTitle, setServiceTitle] = useState('');
  const [preferredDate, setPreferredDate] = useState(defaultDate);
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[1]);
  const [notes, setNotes] = useState('');
  const [gdprConsent, setGdprConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    appointment: Appointment;
    notification: EmailNotification;
  } | null>(null);

  const dialogContainerRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: bookingOpen,
    onClose: closeBookingModal,
    containerRef: dialogContainerRef,
  });

  useEffect(() => {
    if (bookingOpen) {
      if (bookingPrefill.vertical) {
        setVertical(bookingPrefill.vertical);
      }
      if (bookingPrefill.serviceTitle) {
        setServiceTitle(bookingPrefill.serviceTitle);
      } else {
        setServiceTitle('');
      }
      setErrors({});
      setConfirmation(null);
    }
  }, [bookingOpen, bookingPrefill]);

  const verticalServices = useMemo(
    () => services.filter((s) => s.vertical === vertical && s.active),
    [services, vertical]
  );

  if (!bookingOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateAppointmentInput({
      clientName,
      clientEmail,
      clientPhone,
      organization,
      vertical,
      serviceTitle,
      preferredDate,
      preferredSlot,
      notes,
      gdprConsent,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await bookAppointment({
        clientName,
        clientEmail,
        clientPhone,
        organization,
        vertical,
        serviceTitle:
          serviceTitle || verticalServices[0]?.title || 'General Advisory',
        preferredDate,
        preferredSlot,
        notes,
        gdprConsent,
      });
      setConfirmation(result);
      setClientName('');
      setClientEmail('');
      setClientPhone('');
      setOrganization('');
      setNotes('');
      setGdprConsent(false);
      setErrors({});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto"
      onClick={closeBookingModal}
    >
      <div
        ref={dialogContainerRef}
        tabIndex={-1}
        className="w-full max-w-2xl bg-white dark:bg-[#0F1B33] border-t sm:border border-slate-200 dark:border-slate-700 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B2559] text-white pt-2 sm:pt-0 shrink-0">
          <div className="sm:hidden w-10 h-1 rounded-full bg-white/30 mx-auto mb-1" />
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Calendar className="w-5 h-5 text-[#E0A82E] shrink-0" aria-hidden="true" />
              <h2 id="booking-modal-title" className="text-base sm:text-lg font-semibold truncate">
                Schedule an Advisory Consultation
              </h2>
            </div>
            <button
              type="button"
              onClick={closeBookingModal}
              aria-label="Close booking dialog"
              className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-xl sm:rounded-lg text-slate-300 hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
          {confirmation ? (
            <div role="status" aria-live="polite" className="space-y-4 sm:space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                    Consultation Request Confirmed
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Booking Reference:{' '}
                    <span className="font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                      {confirmation.appointment.referenceCode}
                    </span>
                  </p>
                </div>
              </div>

              <div className="rounded-2xl sm:rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Client</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {confirmation.appointment.clientName}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Service</span>
                  <span className="font-medium text-slate-900 dark:text-white text-right">
                    {confirmation.appointment.serviceTitle}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Schedule</span>
                  <span className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                    {confirmation.appointment.preferredDate} ·{' '}
                    {confirmation.appointment.preferredSlot}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Security</span>
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    AES-256-GCM Encrypted Record
                  </span>
                </div>
              </div>

              <div className="rounded-2xl sm:rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Automated Email Notification Dispatched</span>
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 break-words">
                  To: {confirmation.notification.recipientEmail} ·{' '}
                  {confirmation.notification.subject}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {confirmation.notification.preview}
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="w-full sm:w-auto h-11 sm:h-auto px-4 py-2 text-sm font-medium rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Book Another Slot
                </button>
                <button
                  type="button"
                  onClick={closeBookingModal}
                  className="w-full sm:w-auto h-11 sm:h-auto px-5 py-2 text-sm font-semibold rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.clientName)}
                    aria-describedby={errors.clientName ? 'booking-name-error' : undefined}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g., Priya Deshmukh"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                  {errors.clientName && (
                    <p id="booking-name-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      {errors.clientName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Email Address *
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.clientEmail)}
                    aria-describedby={errors.clientEmail ? 'booking-email-error' : undefined}
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="name@organization.in"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                  {errors.clientEmail && (
                    <p id="booking-email-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      {errors.clientEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.clientPhone)}
                    aria-describedby={errors.clientPhone ? 'booking-phone-error' : undefined}
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+91 98110 00000"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                  {errors.clientPhone && (
                    <p id="booking-phone-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      {errors.clientPhone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-org"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Organization / Trust / Constituency
                  </label>
                  <input
                    id="booking-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Optional"
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="booking-vertical"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Advisory Vertical *
                  </label>
                  <select
                    id="booking-vertical"
                    value={vertical}
                    onChange={(e) => {
                      setVertical(e.target.value as VerticalSlug);
                      setServiceTitle('');
                    }}
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  >
                    {VERTICAL_LIST.map((v) => (
                      <option key={v.slug} value={v.slug}>
                        {v.indexLabel}. {v.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="booking-service"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Specific Service
                  </label>
                  <select
                    id="booking-service"
                    value={serviceTitle}
                    onChange={(e) => setServiceTitle(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  >
                    <option value="">General Vertical Consultation</option>
                    {verticalServices.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.number}. {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="booking-date"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Preferred Date *
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.preferredDate)}
                    aria-describedby={errors.preferredDate ? 'booking-date-error' : undefined}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                  />
                  {errors.preferredDate && (
                    <p id="booking-date-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                      {errors.preferredDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-slot"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Time Slot *
                  </label>
                  <select
                    id="booking-slot"
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                    className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Brief Project Requirement
                </label>
                <textarea
                  id="booking-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share your location, timeline, or compliance objective..."
                  className="w-full px-3 py-2.5 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                />
              </div>

              <div className="space-y-1">
                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    id="booking-gdpr-consent"
                    type="checkbox"
                    checked={gdprConsent}
                    aria-required="true"
                    aria-invalid={Boolean(errors.gdprConsent)}
                    aria-describedby={errors.gdprConsent ? 'booking-gdpr-error' : undefined}
                    onChange={(e) => setGdprConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#0B2559] focus:ring-[#C8921F] shrink-0"
                  />
                  <span>
                    I consent to Tiyaso Pvt Ltd processing my contact details under
                    GDPR-compliant encryption strictly for scheduling and automated
                    appointment email notifications.
                  </span>
                </label>
                {errors.gdprConsent && (
                  <p id="booking-gdpr-error" role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.gdprConsent}
                  </p>
                )}
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  <Lock className="w-3.5 h-3.5 text-[#C8921F] shrink-0" aria-hidden="true" />
                  <span>Protected with AES-256-GCM record encryption</span>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto h-12 sm:h-auto px-6 py-2.5 text-sm font-semibold rounded-xl sm:rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  {submitting ? 'Confirming Slot...' : 'Confirm Consultation'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
