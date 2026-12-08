import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import {
  OWNER_SUPER_ADMIN_EMAIL,
  isOwnerSuperAdminEmail,
} from '../../utils/adminAccess';
import type {
  Appointment,
  ContactInquiry,
  PackageEnquiryStatus,
  RoleKey,
} from '../../types/advisory';
import {
  buildActivityLogsCsv,
  triggerFileDownload,
} from '../../utils/exporters';
import { PACKAGE_ENQUIRY_STATUSES } from '../../utils/packages';
import {
  ALL_PERMISSIONS,
  getRoleLabel,
  hasPermission,
  ROLE_DEFINITIONS,
} from '../../utils/rbac';
import { validateEmail } from '../../utils/validators';

export function AppointmentsInquiriesPanel() {
  const {
    appointments,
    inquiries,
    packageEnquiries,
    updateAppointmentStatus,
    updateInquiryStatus,
    updatePackageEnquiryStatus,
    activeRole,
  } = useAdvisory();
  const canManage = hasPermission(activeRole, 'manage_appointments');
  const canManagePackageEnquiries = hasPermission(
    activeRole,
    'manage_package_enquiries'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | Appointment['status']>(
    'all'
  );
  const [inquiryDeskFilter, setInquiryDeskFilter] = useState<
    'all' | 'csr-donor' | 'general'
  >('all');
  const [statusError, setStatusError] = useState<string | null>(null);

  const visibleApts = useMemo(
    () =>
      statusFilter === 'all'
        ? appointments
        : appointments.filter((a) => a.status === statusFilter),
    [appointments, statusFilter]
  );

  const csrInquiryCount = useMemo(
    () => inquiries.filter((i) => i.vertical === 'csr-donor').length,
    [inquiries]
  );

  const visibleInquiries = useMemo(() => {
    if (inquiryDeskFilter === 'csr-donor') {
      return inquiries.filter((i) => i.vertical === 'csr-donor');
    }
    if (inquiryDeskFilter === 'general') {
      return inquiries.filter((i) => i.vertical !== 'csr-donor');
    }
    return inquiries;
  }, [inquiries, inquiryDeskFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
            Client Appointments &amp; Inquiries
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Updating a booking status automatically triggers a tracked client email notification.
          </p>
          {statusError && (
            <p
              role="alert"
              className="mt-2 text-xs text-rose-700 dark:text-rose-400 font-medium"
            >
              {statusError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs rounded-md capitalize font-medium ${
                  statusFilter === st
                    ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
          Scheduled Consultations ({visibleApts.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Reference</th>
                <th className="py-2.5 px-4 font-semibold">Client</th>
                <th className="py-2.5 px-4 font-semibold">Vertical / Service</th>
                <th className="py-2.5 px-4 font-semibold">Schedule</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleApts.map((apt) => (
                <tr key={apt.id}>
                  <td className="py-3 px-4 font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums">
                    {apt.referenceCode}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-white">
                      {apt.clientName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {apt.clientEmail} · {apt.clientPhone}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {apt.serviceTitle || apt.vertical}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {apt.vertical}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {apt.preferredDate} · {apt.preferredSlot}
                  </td>
                  <td className="py-3 px-4">
                    {canManage ? (
                      <select
                        aria-label={`Status for ${apt.referenceCode}`}
                        value={apt.status}
                        onChange={(e) => {
                          setStatusError(null);
                          void updateAppointmentStatus(
                            apt.id,
                            e.target.value as Appointment['status']
                          ).catch((err) => {
                            setStatusError(
                              err instanceof Error
                                ? err.message
                                : 'Unable to update appointment status.'
                            );
                          });
                        }}
                        className="px-2 py-1 text-xs rounded bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white capitalize"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    ) : (
                      <span className="capitalize text-slate-700 dark:text-slate-300">
                        {apt.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contact & CSR/Donor Inquiries Table */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            Contact, Vertical &amp; CSR/Donor Inquiries ({visibleInquiries.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: `All (${inquiries.length})` },
                { key: 'csr-donor', label: `CSR & Donors (${csrInquiryCount})` },
                {
                  key: 'general',
                  label: `General & Verticals (${inquiries.length - csrInquiryCount})`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setInquiryDeskFilter(opt.key)}
                className={`px-2.5 py-1 text-[11px] rounded-md font-medium transition-colors ${
                  inquiryDeskFilter === opt.key
                    ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Sender</th>
                <th className="py-2.5 px-4 font-semibold">Subject &amp; Details</th>
                <th className="py-2.5 px-4 font-semibold">Desk / Vertical</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleInquiries.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-6 px-4 text-center text-slate-500 dark:text-slate-400"
                  >
                    No inquiries found for this filter.
                  </td>
                </tr>
              ) : (
                visibleInquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 px-4 align-top">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {inq.name}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {inq.email}
                      </div>
                      {inq.phone && (
                        <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {inq.phone}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-md align-top">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {inq.subject}
                      </div>
                      <div
                        className={`text-slate-500 dark:text-slate-400 mt-1 ${
                          inq.vertical === 'csr-donor'
                            ? 'whitespace-pre-line text-[11px] leading-relaxed'
                            : 'line-clamp-2'
                        }`}
                      >
                        {inq.message}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      {inq.vertical === 'csr-donor' ? (
                        <span className="font-semibold text-[#A37010] dark:text-[#E0A82E]">
                          CSR / Donor Desk
                        </span>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-300">
                          {inq.vertical || 'general'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top">
                      {canManage ? (
                        <select
                          aria-label={`Inquiry status for ${inq.name}`}
                          value={inq.status}
                          onChange={(e) => {
                            setStatusError(null);
                            void updateInquiryStatus(
                              inq.id,
                              e.target.value as ContactInquiry['status']
                            ).catch((err) => {
                              setStatusError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to update inquiry status.'
                              );
                            });
                          }}
                          className="px-2 py-1 text-xs rounded bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        >
                          <option value="new">New</option>
                          <option value="in-review">In Review</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      ) : (
                        <span>{inq.status}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Package Consultation Enquiries Table */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
          <span>Package Consultation Enquiries ({packageEnquiries.length})</span>
          <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
            Synced with Package Management → Enquiries
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Reference</th>
                <th className="py-2.5 px-4 font-semibold">Client</th>
                <th className="py-2.5 px-4 font-semibold">Selected Package &amp; Category</th>
                <th className="py-2.5 px-4 font-semibold">City &amp; Requirement</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {packageEnquiries.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 px-4 text-center text-slate-500 dark:text-slate-400"
                  >
                    No package enquiries submitted yet.
                  </td>
                </tr>
              ) : (
                packageEnquiries.map((enq) => (
                  <tr key={enq.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] whitespace-nowrap tabular-nums">
                      {enq.referenceCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {enq.fullName}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {enq.email} · {enq.phone}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {enq.packageName}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {enq.categoryName} · {enq.packagePriceLabel}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {enq.city}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 line-clamp-2">
                        {enq.message}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {canManagePackageEnquiries ? (
                        <select
                          aria-label={`Package enquiry status for ${enq.referenceCode}`}
                          value={enq.status}
                          onChange={(e) =>
                            void updatePackageEnquiryStatus(
                              enq.id,
                              e.target.value as PackageEnquiryStatus
                            )
                          }
                          className="px-2 py-1 text-xs rounded bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                        >
                          {PACKAGE_ENQUIRY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="capitalize text-slate-700 dark:text-slate-300">
                          {enq.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TeamRbacPanel() {
  const {
    teamMembers,
    addTeamMember,
    updateTeamMemberRole,
    toggleTeamMemberStatus,
    removeTeamMember,
    activeRole,
  } = useAdvisory();
  const canManage = hasPermission(activeRole, 'manage_rbac');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RoleKey>('content_editor');
  const [department, setDepartment] = useState('Advisory Operations');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || submitting) return;
    setFeedback(null);
    if (name.trim().length < 2 || !validateEmail(email)) {
      setFeedback({
        type: 'error',
        text: 'Enter a valid full name and Google email address.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await addTeamMember({ name, email, role, department });
      setName('');
      setEmail('');
      setFeedback({
        type: 'success',
        text: `Access granted: ${created.email} can now sign in with Google as ${getRoleLabel(created.role)}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to authorize this email address right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
            Authorized Admin Emails &amp; Access Control
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Only{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {OWNER_SUPER_ADMIN_EMAIL}
            </span>{' '}
            (Super Admin) and emails listed below with <strong className="font-semibold">Active</strong>{' '}
            status can log into the Admin Dashboard. All other Google accounts are automatically blocked.
          </p>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-[#0B2559]/5 dark:bg-[#C8921F]/10 border border-[#0B2559]/15 dark:border-[#C8921F]/30 flex items-start gap-3">
        <ShieldCheck
          className="w-5 h-5 text-[#0B2559] dark:text-[#E0A82E] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          <span className="font-semibold text-[#0B2559] dark:text-[#F0C466]">
            Strict Allowlist Enforced (Cloud + Auth):
          </span>{' '}
          Anyone signing in with an unapproved Google account is immediately signed out and blocked by
          Firestore security rules. Add a user&apos;s exact Google email below to grant access, or suspend/revoke
          it anytime for instant lockout.
        </div>
      </div>

      {canManage && (
        <form
          onSubmit={handleAddMember}
          className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Add Authorized Admin Email
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Enter the Google email address you want to allow into the Admin Console and choose their role.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="email"
              aria-label="Authorized Google email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="person@gmail.com"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              aria-label="Member full name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <select
              aria-label="Member role"
              value={role}
              onChange={(e) => setRole(e.target.value as RoleKey)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {(Object.keys(ROLE_DEFINITIONS) as RoleKey[]).map((rk) => (
                <option key={rk} value={rk}>
                  {ROLE_DEFINITIONS[rk].label}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Department"
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            {feedback ? (
              <span
                role="status"
                className={`text-xs font-medium ${
                  feedback.type === 'error'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {feedback.text}
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? 'Saving Access...' : 'Grant Admin Access'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Authorized Admin Allowlist Table */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[640px]">
          <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Authorized Email &amp; Name</th>
              <th className="py-2.5 px-4 font-semibold">RBAC Role</th>
              <th className="py-2.5 px-4 font-semibold">Login Access</th>
              <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {teamMembers.map((member) => {
              const isOwner = isOwnerSuperAdminEmail(member.email);
              const isActive = member.status === 'active';
              return (
                <tr key={member.id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {member.name}
                      </span>
                      {isOwner && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B2559]/10 dark:bg-[#C8921F]/20 text-[#0B2559] dark:text-[#F0C466] text-[10px] font-semibold">
                          <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                          Owner · Permanent
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {member.email}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {canManage && !isOwner ? (
                      <select
                        aria-label={`Role for ${member.name}`}
                        value={member.role}
                        onChange={(e) =>
                          void updateTeamMemberRole(
                            member.id,
                            e.target.value as RoleKey
                          )
                        }
                        className="px-2 py-1 text-xs rounded bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      >
                        {(Object.keys(ROLE_DEFINITIONS) as RoleKey[]).map((rk) => (
                          <option key={rk} value={rk}>
                            {ROLE_DEFINITIONS[rk].label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {getRoleLabel(member.role)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isActive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isActive ? (
                        <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {isActive ? 'Allowed (Active)' : 'Blocked (Suspended)'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {isOwner ? (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Protected Super Admin
                      </span>
                    ) : canManage ? (
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleTeamMemberStatus(member.id)}
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                            isActive
                              ? 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                              : 'border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                          }`}
                        >
                          {isActive ? 'Suspend' : 'Activate'}
                        </button>
                        {confirmRevokeId === member.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmRevokeId(null);
                                void removeTeamMember(member.id);
                              }}
                              className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm Revoke
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(member.id)}
                            aria-label={`Revoke access for ${member.email}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">View Only</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Permission Matrix */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
          RBAC Permission Matrix
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Capability</th>
                {(Object.keys(ROLE_DEFINITIONS) as RoleKey[]).map((rk) => (
                  <th key={rk} className="py-2.5 px-4 font-semibold text-center">
                    {ROLE_DEFINITIONS[rk].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key}>
                  <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {perm.label}
                  </td>
                  {(Object.keys(ROLE_DEFINITIONS) as RoleKey[]).map((rk) => {
                    const allowed = hasPermission(rk, perm.key);
                    return (
                      <td key={rk} className="py-2.5 px-4 text-center">
                        <span
                          className={
                            allowed
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-slate-400 dark:text-slate-600'
                          }
                        >
                          {allowed ? 'Allowed' : 'Restricted'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SecurityAuditBackupPanel() {
  const {
    activityLogs,
    emailNotifications,
    cloudBackups,
    createEncryptedBackup,
    activeRole,
    appointments,
    inquiries,
    subscribers,
  } = useAdvisory();

  const canExport = hasPermission(activeRole, 'export_reports');
  const canBackup = hasPermission(activeRole, 'manage_backups');

  const [backupLabel, setBackupLabel] = useState('Monthly Compliance Cloud Snapshot');
  const [passphrase, setPassphrase] = useState('');
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'info' | 'warning' | 'security'>('all');

  const filteredLogs = useMemo(
    () =>
      severityFilter === 'all'
        ? activityLogs
        : activityLogs.filter((l) => l.severity === severityFilter),
    [activityLogs, severityFilter]
  );

  const handleExportLogsCsv = () => {
    const csv = buildActivityLogsCsv(filteredLogs);
    triggerFileDownload(
      `tiyaso-activity-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportLogsJson = () => {
    triggerFileDownload(
      `tiyaso-activity-logs-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(filteredLogs, null, 2),
      'application/json'
    );
  };

  const handleGdprExport = () => {
    const gdprBundle = {
      exportedAt: new Date().toISOString(),
      controller: 'Tiyaso Pvt Ltd — TiyaSo Advisory Consultation',
      complianceStandard: 'GDPR Article 20 Data Portability & Retention Audit',
      consentVerifiedAppointments: appointments.filter((a) => a.gdprConsent).length,
      totalInquiries: inquiries.length,
      activeSubscribers: subscribers.filter((s) => s.active).length,
      auditTrailEntries: activityLogs.length,
    };
    triggerFileDownload(
      `tiyaso-gdpr-compliance-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(gdprBundle, null, 2),
      'application/json'
    );
  };

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canBackup) return;
    const created = await createEncryptedBackup(backupLabel, passphrase);
    setPassphrase('');
    setBackupStatus(
      `Encrypted backup "${created.label}" created (${created.recordCount} records · SHA-256: ${created.checksumSha256.slice(0, 16)}…).`
    );
    if (created.encryptedBlob) {
      triggerFileDownload(
        `${created.id}.tiyaso-aes256.json`,
        created.encryptedBlob,
        'application/json'
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Cloud Backup & GDPR Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0B2559] dark:text-white">
            <CloudUpload className="w-4 h-4 text-[#C8921F]" />
            <span>Encrypted Cloud Storage Backup (AES-256-GCM)</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Generate a full, client-side AES-256-GCM encrypted backup snapshot of all services, blog posts, appointments, inquiries, and audit logs with SHA-256 integrity hashing.
          </p>

          <form onSubmit={handleCreateBackup} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="bkp-label" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Snapshot Label
                </label>
                <input
                  id="bkp-label"
                  type="text"
                  disabled={!canBackup}
                  value={backupLabel}
                  onChange={(e) => setBackupLabel(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="bkp-pass" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Vault Encryption Passphrase (Optional)
                </label>
                <input
                  id="bkp-pass"
                  type="password"
                  disabled={!canBackup}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Uses session vault key if blank"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!canBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Create &amp; Download Encrypted Backup</span>
              </button>
              {canExport && (
                <button
                  type="button"
                  onClick={handleGdprExport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C8921F]" />
                  <span>Export GDPR Audit Pack</span>
                </button>
              )}
            </div>
            {backupStatus && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{backupStatus}</span>
              </p>
            )}
          </form>
        </div>

        <div className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Cloud Snapshot History ({cloudBackups.length})
          </h3>
          <div className="space-y-3 max-h-56 overflow-y-auto">
            {cloudBackups.map((b) => (
              <div
                key={b.id}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  {b.label}
                </div>
                <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {b.encryption} · {b.recordCount} records · {(b.sizeBytes / 1024).toFixed(1)} KB
                </div>
                <div className="font-mono text-[11px] text-slate-500 truncate">
                  SHA-256: {b.checksumSha256}
                </div>
                <div className="text-[11px] text-slate-400">
                  {b.region} · {new Date(b.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity & Audit Logs Table with Export */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              User &amp; Administrative Activity Audit Logs ({filteredLogs.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immutable ledger of RBAC changes, content edits, bookings, and backups.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter logs by severity"
              value={severityFilter}
              onChange={(e) =>
                setSeverityFilter(
                  e.target.value as 'all' | 'info' | 'warning' | 'security'
                )
              }
              className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="all">All Severities</option>
              <option value="security">Security</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
            {canExport && (
              <>
                <button
                  type="button"
                  onClick={handleExportLogsCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Logs CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportLogsJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-4 font-semibold">Actor</th>
                <th className="py-2.5 px-4 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Details</th>
                <th className="py-2.5 px-4 font-semibold">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-mono text-slate-800 dark:text-slate-200">
                      {log.actorEmail}
                    </div>
                    <div className="text-[11px] text-slate-500">{log.actorRole}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-medium text-[#0B2559] dark:text-[#E0A82E]">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    {log.details}
                  </td>
                  <td className="py-2.5 px-4 capitalize">
                    <span
                      className={
                        log.severity === 'security'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : log.severity === 'warning'
                          ? 'text-amber-700 dark:text-amber-400 font-semibold'
                          : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      {log.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Automated Email Notification Queue */}
      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Mail className="w-4 h-4 text-[#C8921F]" />
          <span>Automated Email Notifications Dispatch Queue ({emailNotifications.length})</span>
        </div>
        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Recipient</th>
                <th className="py-2.5 px-4 font-semibold">Subject</th>
                <th className="py-2.5 px-4 font-semibold">Template</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {emailNotifications.map((n) => (
                <tr key={n.id}>
                  <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                    {n.recipientEmail}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                    {n.subject}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                    {n.template}
                  </td>
                  <td className="py-2.5 px-4 capitalize text-emerald-700 dark:text-emerald-400 font-medium">
                    {n.deliveryStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
