import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import {
  adminUpdateCredentialsSchema,
  evaluatePasswordStrength,
} from '../../utils/adminAuthPolicy';

export function AdminCredentialsPanel() {
  const {
    activeActorEmail,
    adminSessionMode,
    adminAuthStatus,
    adminSessionExpiresAt,
    hasServerCredentialSession,
    firebaseUser,
    mfaEnabled,
    mfaSecret,
    signInWithGoogleAdmin,
    updateAdminCredentials,
    fetchAdminEmailStatus,
    sendTestAdminEmail,
    enableMfaWithCode,
    disableMfa,
    signOutAdmin,
  } = useAdvisory();

  // Change ID & Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState(activeActorEmail);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Firebase Cloud Sync connector
  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  // Optional Real TOTP 2FA setup
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Server-side Resend email status & live test dispatch
  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    fromEmail: string;
    isCustomDomain: boolean;
    adminRecipient: string;
  } | null>(null);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    if (!hasServerCredentialSession) return;
    void fetchAdminEmailStatus().then((status) => {
      if (active && status) {
        setEmailStatus(status);
      }
    });
    return () => {
      active = false;
    };
  }, [hasServerCredentialSession, fetchAdminEmailStatus]);

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    setTestEmailResult(null);
    try {
      const res = await sendTestAdminEmail();
      setTestEmailResult({ ok: true, message: res.message });
    } catch (err) {
      setTestEmailResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unable to dispatch test email right now.',
      });
    } finally {
      setSendingTestEmail(false);
    }
  };

  const strength = evaluatePasswordStrength(newPassword);

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const normalizedNewEmail =
      newEmail.trim().toLowerCase() !== activeActorEmail.toLowerCase()
        ? newEmail.trim().toLowerCase()
        : undefined;

    const parsed = adminUpdateCredentialsSchema.safeParse({
      currentPassword,
      newEmail: normalizedNewEmail,
      newPassword: newPassword || undefined,
      confirmPassword: confirmPassword || undefined,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ||
          'Please verify all credential fields before saving.'
      );
      return;
    }

    setSaving(true);
    try {
      const result = await updateAdminCredentials({
        currentPassword: parsed.data.currentPassword,
        newEmail: parsed.data.newEmail,
        newPassword: parsed.data.newPassword,
        confirmPassword: parsed.data.confirmPassword,
      });

      const changedParts = [
        result.emailChanged ? `Admin ID changed to ${result.email}` : '',
        result.passwordChanged ? 'Admin password updated' : '',
      ].filter(Boolean);

      setSuccessMsg(
        `${changedParts.join(' and ')}. All older sessions have been invalidated.${
          result.firebaseNote ? ` ${result.firebaseNote}` : ''
        }`
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNewEmail(result.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not update credentials.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConnectGoogleSync = async () => {
    setConnectingGoogle(true);
    setCloudNotice(null);
    try {
      await signInWithGoogleAdmin();
      setCloudNotice('Connected to Google Auth — live Firebase Cloud Sync is now active.');
    } catch (err) {
      setCloudNotice(
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was closed or blocked.'
      );
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaMsg(null);
    const ok = await enableMfaWithCode(mfaCode);
    if (!ok) {
      setMfaMsg(
        'Invalid 6-digit code. Add the Base32 secret to Google Authenticator / Authy first, then enter the current code.'
      );
      return;
    }
    setMfaCode('');
    setShowMfaSetup(false);
    setMfaMsg('Authenticator App 2FA is now enabled for future admin sign-ins.');
  };

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(mfaSecret);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const strengthColors = [
    'bg-slate-200 dark:bg-slate-700',
    'bg-rose-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-emerald-600',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
            <span>Admin Account &amp; Credentials</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Change your Admin Login ID (email), rotate your password, link Firebase
            Cloud Sync, and manage active admin sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOutAdmin(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out All Devices</span>
        </button>
      </div>

      {/* Active Session Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Active Admin ID
          </div>
          <div className="text-sm font-mono font-semibold text-[#0B2559] dark:text-white truncate">
            {activeActorEmail}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
            Super Admin · Server Verified
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Session Security
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {adminSessionMode === 'firebase'
              ? 'Firebase + Server Session'
              : 'In-Memory Signed Bearer Token'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {adminSessionExpiresAt
              ? `Expires ${new Date(adminSessionExpiresAt).toLocaleTimeString('en-IN')}`
              : 'Active authenticated session'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Cloud Firestore Sync
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {firebaseUser?.emailVerified
              ? 'Connected (Live Cloud Sync)'
              : 'ID/Password Session Only'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {firebaseUser?.emailVerified
              ? `Synced via ${firebaseUser.email}`
              : 'Connect Google below to write directly to Firestore'}
          </div>
        </div>
      </div>

      {/* Change Admin ID & Password Card */}
      <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Change Admin Login ID &amp; Password
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Update your admin email ID, set a new password, or change both together.
            Current password verification is required for every change.
          </p>
        </div>

        {adminAuthStatus.mode === 'env' ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 space-y-1">
            <p className="font-semibold">
              Environment Secret Override Active (ADMIN_EMAIL / ADMIN_PASSWORD)
            </p>
            <p>
              Your admin credentials are currently managed through server environment
              secrets. To change them permanently, update{' '}
              <code className="font-mono">ADMIN_EMAIL</code> and{' '}
              <code className="font-mono">ADMIN_PASSWORD</code> in{' '}
              <strong>Settings → Secrets</strong>.
            </p>
          </div>
        ) : !hasServerCredentialSession ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <p>
              You signed in via Google Auth. To change your server Admin ID or
              password, sign out and sign in with your Admin ID &amp; Password first.
            </p>
          </div>
        ) : (
          <form onSubmit={handleUpdateCredentials} noValidate className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Current Password */}
              <div className="space-y-1">
                <label
                  htmlFor="cred-current-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Current Password *
                </label>
                <div className="relative">
                  <Lock
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="cred-current-password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Verify current password"
                    className="w-full pl-9 pr-10 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                  >
                    {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* New Admin ID (Email) */}
              <div className="space-y-1">
                <label
                  htmlFor="cred-new-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Admin Login ID (Email)
                </label>
                <div className="relative">
                  <Mail
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="cred-new-email"
                    type="email"
                    autoComplete="username"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="nts2tech@gmail.com"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-1">
                <label
                  htmlFor="cred-new-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  New Password (leave blank to keep current)
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="cred-new-password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 10 chars, upper, lower, digit & symbol"
                    className="w-full pl-9 pr-10 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                  >
                    {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1">
                <label
                  htmlFor="cred-confirm-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="cred-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-9 pr-10 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                  >
                    {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {newPassword.length > 0 && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    New Password Strength
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {strength.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className={`h-1.5 rounded-full ${
                        strength.score >= bar
                          ? strengthColors[strength.score]
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  {[
                    { ok: strength.checks.minLength, label: '10+ chars' },
                    { ok: strength.checks.hasUpper, label: 'Uppercase' },
                    { ok: strength.checks.hasLower, label: 'Lowercase' },
                    { ok: strength.checks.hasNumber, label: 'Number' },
                    { ok: strength.checks.hasSymbol, label: 'Symbol' },
                  ].map((r) => (
                    <span
                      key={r.label}
                      className={`inline-flex items-center gap-1 ${
                        r.ok ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''
                      }`}
                    >
                      <Check className={`w-3 h-3 ${r.ok ? '' : 'opacity-30'}`} />
                      <span>{r.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Updating...' : 'Update Admin ID / Password'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Firebase Cloud Sync & Optional Real TOTP 2FA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Cloud Sync Panel */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Cloud className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
            <span>Firebase Cloud Firestore Sync</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {firebaseUser?.emailVerified
              ? `Live Cloud Firestore write access is connected via ${firebaseUser.email}. All edits to services, packages, testimonials, and branding publish globally.`
              : 'Connect your authorized Google account (nts2tech@gmail.com) to publish changes directly to Cloud Firestore in real time.'}
          </p>
          {!firebaseUser?.emailVerified && (
            <button
              type="button"
              onClick={() => void handleConnectGoogleSync()}
              disabled={connectingGoogle}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {connectingGoogle
                  ? 'Connecting...'
                  : 'Connect Google Cloud Sync'}
              </span>
            </button>
          )}
          {cloudNotice && (
            <p className="text-xs text-slate-600 dark:text-slate-300">{cloudNotice}</p>
          )}
        </div>

        {/* Real Optional TOTP 2FA Panel */}
        <div className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <ShieldCheck className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
              <span>Authenticator App 2FA (Optional)</span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                mfaEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {mfaEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Require a 6-digit RFC 6238 code from Google Authenticator or Authy after
            entering your password. Codes are never displayed on the login screen.
          </p>

          {mfaEnabled ? (
            <button
              type="button"
              onClick={disableMfa}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Disable Authenticator 2FA
            </button>
          ) : !showMfaSetup ? (
            <button
              type="button"
              onClick={() => setShowMfaSetup(true)}
              className="px-3.5 py-2 rounded-lg border border-[#0B2559] dark:border-[#E0A82E] text-[#0B2559] dark:text-[#E0A82E] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              Configure Authenticator App
            </button>
          ) : (
            <form onSubmit={handleEnableMfa} className="space-y-3 pt-1">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500">
                    Setup Key (Base32)
                  </div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white truncate">
                    {mfaSecret}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopySecret()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-medium shrink-0"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit app code"
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                >
                  Verify &amp; Enable
                </button>
              </div>
            </form>
          )}

          {mfaMsg && (
            <p className="text-xs text-slate-600 dark:text-slate-300">{mfaMsg}</p>
          )}
        </div>
      </div>

      {/* Transactional Email Delivery (Resend) Status & Test */}
      <div className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Mail className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
            <span>Transactional Email Delivery (Resend)</span>
          </div>
          {emailStatus && (
            <span
              className={`text-xs font-semibold ${
                emailStatus.configured
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {emailStatus.configured
                ? emailStatus.isCustomDomain
                  ? 'Connected · Custom Domain Sender'
                  : 'Connected · Sandbox Sender'
                : 'Secret Pending (RESEND_API_KEY)'}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Powers Admin password reset tokens and instant lead alerts for new
          consultations, CSR &amp; donor inquiries, and package requests. API
          keys are kept strictly on the server via{' '}
          <strong className="font-semibold text-slate-800 dark:text-slate-100">
            Settings → Secrets
          </strong>
          .
        </p>

        {emailStatus && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Active Sender:{' '}
              </span>
              <span className="font-mono text-slate-900 dark:text-white">
                {emailStatus.fromEmail}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Admin Alert Recipient:{' '}
              </span>
              <span className="font-mono text-slate-900 dark:text-white">
                {emailStatus.adminRecipient}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!hasServerCredentialSession || sendingTestEmail}
            onClick={() => void handleSendTestEmail()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {sendingTestEmail ? 'Sending Test Email...' : 'Send Live Test Email'}
            </span>
          </button>
          {!hasServerCredentialSession && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Sign in with Admin ID &amp; Password to run a live server test.
            </span>
          )}
        </div>

        {testEmailResult && (
          <div
            role={testEmailResult.ok ? 'status' : 'alert'}
            className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
              testEmailResult.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {testEmailResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{testEmailResult.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}
