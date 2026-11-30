import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import {
  DEFAULT_ADMIN_EMAIL,
  adminForgotPasswordSchema,
  adminLoginSchema,
  adminResetPasswordSchema,
  adminSetupSchema,
  evaluatePasswordStrength,
  maskAdminEmail,
  strongAdminPasswordSchema,
} from '../../utils/adminAuthPolicy';
import { verifyTotpCode } from '../../utils/mfa';

type AuthGateView = 'signin' | 'forgot-request' | 'forgot-token' | 'forgot-google';

const STRENGTH_COLORS = [
  'bg-slate-200 dark:bg-slate-700',
  'bg-rose-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-emerald-600',
];

function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password.length) return null;
  const strength = evaluatePasswordStrength(password);

  return (
    <div className="pt-1.5 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-500 dark:text-slate-400">Password Strength</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {strength.label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`h-1.5 rounded-full transition-colors ${
              strength.score >= bar
                ? STRENGTH_COLORS[strength.score]
                : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500 dark:text-slate-400">
        {[
          { ok: strength.checks.minLength, label: '10+ characters' },
          { ok: strength.checks.hasUpper, label: 'Uppercase (A-Z)' },
          { ok: strength.checks.hasLower, label: 'Lowercase (a-z)' },
          { ok: strength.checks.hasNumber, label: 'Number (0-9)' },
          { ok: strength.checks.hasSymbol, label: 'Special symbol (@#$)' },
        ].map((rule) => (
          <span
            key={rule.label}
            className={`inline-flex items-center gap-1 ${
              rule.ok ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''
            }`}
          >
            <Check
              className={`w-3 h-3 ${rule.ok ? 'opacity-100' : 'opacity-30'}`}
              aria-hidden="true"
            />
            <span>{rule.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function AdminAuthGate() {
  const {
    adminSessionMode,
    adminAuthStatus,
    mfaEnabled,
    mfaSecret,
    setupInitialAdminCredentials,
    signInWithCredentials,
    signInWithGoogleAdmin,
    requestAdminPasswordReset,
    completeAdminPasswordReset,
    resetAdminPasswordWithGoogle,
    completeMfaChallenge,
    signOutAdmin,
    activeActorEmail,
  } = useAdvisory();

  const [view, setView] = useState<AuthGateView>('signin');

  // Credentials form state (used for both first-run setup and normal sign-in)
  const [email, setEmail] = useState(
    adminAuthStatus.defaultEmail || DEFAULT_ADMIN_EMAIL
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  // Forgot Password / Recovery state
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetNew, setShowResetNew] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetRequestFeedback, setResetRequestFeedback] = useState<{
    message: string;
    emailProviderConfigured: boolean;
    firebaseEmailDispatched: boolean;
  } | null>(null);

  // Real TOTP 2FA challenge state (only shown if admin explicitly enabled 2FA)
  const [totpInput, setTotpInput] = useState('');
  const [mfaError, setMfaError] = useState<string | null>(null);

  useEffect(() => {
    if (adminAuthStatus.defaultEmail) {
      setEmail(adminAuthStatus.defaultEmail);
    }
  }, [adminAuthStatus.defaultEmail]);

  const isInitialSetup = adminAuthStatus.mode === 'unclaimed';
  const isEnvManaged = adminAuthStatus.mode === 'env';

  const handleCapsLockCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  const switchView = (nextView: AuthGateView) => {
    setAuthError(null);
    if (nextView === 'forgot-request' && !resetEmail) {
      setResetEmail(email || '');
    }
    if (nextView !== 'signin') {
      setAuthNotice(null);
    }
    setView(nextView);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (isInitialSetup) {
      const parsed = adminSetupSchema.safeParse({
        email,
        password,
        confirmPassword,
      });
      if (!parsed.success) {
        setAuthError(
          parsed.error.issues[0]?.message || 'Please check the setup fields.'
        );
        return;
      }
      setSubmitting(true);
      try {
        await setupInitialAdminCredentials(parsed.data);
        setPassword('');
        setConfirmPassword('');
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to activate admin account.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setAuthError(
        parsed.error.issues[0]?.message || 'Enter a valid Admin ID and password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await signInWithCredentials(parsed.data.email, parsed.data.password);
      setPassword('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Invalid Admin ID or password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPasswordRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetRequestFeedback(null);

    const parsed = adminForgotPasswordSchema.safeParse({ email: resetEmail });
    if (!parsed.success) {
      setAuthError(
        parsed.error.issues[0]?.message || 'Enter a valid registered admin email.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestAdminPasswordReset(parsed.data.email);
      setResetRequestFeedback(res);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to initiate password reset right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTokenResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const parsed = adminResetPasswordSchema.safeParse({
      email: resetEmail,
      token: resetToken,
      newPassword: resetNewPassword,
      confirmPassword: resetConfirmPassword,
    });
    if (!parsed.success) {
      setAuthError(
        parsed.error.issues[0]?.message ||
          'Check your email, reset token, and new password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await completeAdminPasswordReset(parsed.data);
      setEmail(res.email);
      setResetToken('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResetRequestFeedback(null);
      setPassword('');
      setAuthNotice(res.message);
      setView('signin');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Invalid or expired password reset token.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleVerifiedReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const passCheck = strongAdminPasswordSchema.safeParse(resetNewPassword);
    if (!passCheck.success) {
      setAuthError(
        passCheck.error.issues[0]?.message ||
          'New password must meet all complexity requirements.'
      );
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setAuthError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetAdminPasswordWithGoogle({
        newPassword: resetNewPassword,
        confirmPassword: resetConfirmPassword,
      });
      if (res.email) setEmail(res.email);
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResetRequestFeedback(null);
      setPassword('');
      setAuthNotice(res.message);
      setView('signin');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google account verification could not be completed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setLoadingGoogle(true);
    try {
      await signInWithGoogleAdmin();
    } catch (err) {
      const rawMessage =
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was closed or blocked.';
      if (rawMessage.includes('auth/unauthorized-domain')) {
        const currentHost =
          typeof window !== 'undefined' ? window.location.hostname : 'your domain';
        setAuthError(
          `Domain "${currentHost}" is not yet allowlisted in Firebase Authentication. Open Firebase Console -> Authentication -> Settings -> Authorized domains and add "${currentHost}" (and "www.${currentHost.replace(/^www\./, '')}"), then try again.`
        );
      } else {
        setAuthError(rawMessage);
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaError(null);
    const ok = await verifyTotpCode(mfaSecret, totpInput);
    if (!ok) {
      setMfaError(
        'Invalid 6-digit authenticator code. Enter the current code from your authenticator app.'
      );
      return;
    }
    completeMfaChallenge();
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-[#081021]">
      <div className="w-full max-w-lg bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        {adminSessionMode === 'none' ? (
          view === 'signin' ? (
            <>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isInitialSetup
                      ? 'First-Time Admin Account Activation'
                      : 'TiyaSo Enterprise Admin Governance'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  {isInitialSetup
                    ? 'Set Up Super Admin Password'
                    : 'Administrative Console Sign-In'}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isInitialSetup
                    ? 'Activate your Super Admin console by confirming your Admin ID and setting a strong password. You can update your Admin ID and password anytime from the dashboard.'
                    : 'Sign in with your verified Admin ID and password to manage services, packages, testimonials, client leads, and site settings.'}
                </p>
              </div>

              {adminAuthStatus.loading ? (
                <div className="py-8 space-y-3 animate-pulse">
                  <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  <div className="h-11 rounded-lg bg-slate-200 dark:bg-slate-700" />
                </div>
              ) : (
                <>
                  {authNotice && (
                    <div
                      role="status"
                      className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2"
                    >
                      <CheckCircle2
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{authNotice}</span>
                    </div>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                    >
                      <AlertTriangle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{authError}</span>
                    </div>
                  )}

                  {!adminAuthStatus.backendAvailable && (
                    <div className="space-y-3">
                      <div
                        role="status"
                        className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1.5 leading-relaxed"
                      >
                        <div className="font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Static Vite Hosting Detected</span>
                        </div>
                        <p>
                          Sign in below with your authorized Google Admin account (
                          <span className="font-mono">{adminAuthStatus.defaultEmail}</span>
                          ). To enable password login and server-side Resend emails, deploy with the{' '}
                          <strong>Express</strong> Node.js preset (Entry file:{' '}
                          <span className="font-mono">server.ts</span>).
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={loadingGoogle}
                        className="w-full py-3 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors disabled:opacity-60"
                      >
                        {loadingGoogle
                          ? 'Connecting to Google Auth...'
                          : 'Sign In with Google (Super Admin)'}
                      </button>
                    </div>
                  )}

                  {adminAuthStatus.backendAvailable && (
                  <>
                  <form
                    onSubmit={handleCredentialsSubmit}
                    noValidate
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-email-id"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        Admin ID (Email) *
                      </label>
                      <div className="relative">
                        <Mail
                          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="admin-email-id"
                          type="email"
                          autoComplete="username"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="admin@tiyaso.com"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="admin-password-input"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          {isInitialSetup ? 'Create Admin Password *' : 'Password *'}
                        </label>
                        {!isInitialSetup && (
                          <button
                            type="button"
                            onClick={() => switchView('forgot-request')}
                            className="text-xs font-medium text-[#0B2559] dark:text-[#E0A82E] hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock
                          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="admin-password-input"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            isInitialSetup ? 'new-password' : 'current-password'
                          }
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onKeyUp={handleCapsLockCheck}
                          placeholder={
                            isInitialSetup
                              ? 'Enter strong admin password'
                              : 'Enter your admin password'
                          }
                          className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {capsLockOn && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Caps Lock is active.</span>
                        </p>
                      )}

                      {isInitialSetup && <PasswordStrengthMeter password={password} />}
                    </div>

                    {isInitialSetup && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-confirm-password"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Confirm Admin Password *
                        </label>
                        <div className="relative">
                          <Lock
                            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="admin-confirm-password"
                            type={showConfirm ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your admin password"
                            className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((prev) => !prev)}
                            aria-label={
                              showConfirm
                                ? 'Hide confirm password'
                                : 'Show confirm password'
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            {showConfirm ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {submitting
                          ? isInitialSetup
                            ? 'Activating Admin Account...'
                            : 'Verifying Credentials...'
                          : isInitialSetup
                            ? 'Activate Admin Account & Sign In'
                            : 'Sign In to Admin Console'}
                      </span>
                    </button>
                  </form>

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="px-2.5 bg-white dark:bg-[#0F1B33] text-slate-500">
                        or sign in with Google Cloud Sync
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loadingGoogle}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors disabled:opacity-60"
                  >
                    {loadingGoogle
                      ? 'Connecting to Google Auth...'
                      : 'Sign In with Google (Firebase Cloud Sync)'}
                  </button>
                  </>
                  )}
                </>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <p>
                  Authorized Super Admin:{' '}
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {isInitialSetup
                      ? adminAuthStatus.defaultEmail
                      : maskAdminEmail(adminAuthStatus.defaultEmail)}
                  </span>
                </p>
                <p>
                  Protections: Server-Verified Scrypt Hashing · Brute-Force Lockout ·
                  In-Memory Signed Session · Immutable Audit Trail
                </p>
              </div>
            </>
          ) : view === 'forgot-request' ? (
            <>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => switchView('signin')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B2559] dark:text-slate-400 dark:hover:text-[#E0A82E]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Admin Sign-In</span>
                </button>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E] block">
                  <KeyRound className="w-4 h-4 inline mr-1" aria-hidden="true" />
                  <span>Secure Account Recovery</span>
                </div>
                <h1 className="text-2xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  Reset Admin Password
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Enter your registered Super Admin email address to initiate a
                  password reset. Reset tokens expire in 15 minutes and can only be
                  used once.
                </p>
              </div>

              {isEnvManaged && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  Your server admin password is currently controlled via environment
                  secrets (<code className="font-mono">ADMIN_PASSWORD</code>). Update
                  it in <strong>Settings → Secrets</strong> to rotate the server
                  passcode, or submit below to send a Firebase Auth reset link if
                  enabled.
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{authError}</span>
                </div>
              )}

              {resetRequestFeedback && (
                <div
                  role="status"
                  className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-3"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{resetRequestFeedback.message}</p>
                  </div>

                  {!isEnvManaged && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => switchView('forgot-token')}
                        className="px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                      >
                        Enter Reset Token
                      </button>
                      <button
                        type="button"
                        onClick={() => switchView('forgot-google')}
                        className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-medium hover:bg-emerald-100/60 dark:hover:bg-emerald-900/30"
                      >
                        Reset via Verified Google Account
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form
                onSubmit={handleForgotPasswordRequest}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-reset-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Registered Admin Email *
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-reset-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Enter registered admin email"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Initiating Secure Reset...'
                      : 'Send Password Reset Instructions'}
                  </span>
                </button>
              </form>

              {!isEnvManaged && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => switchView('forgot-token')}
                    className="font-medium text-[#0B2559] dark:text-[#E0A82E] hover:underline"
                  >
                    Already have a reset token?
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView('forgot-google')}
                    className="font-medium text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    Verify via Google Account
                  </button>
                </div>
              )}
            </>
          ) : view === 'forgot-token' ? (
            <>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => switchView('forgot-request')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B2559] dark:text-slate-400 dark:hover:text-[#E0A82E]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Reset Request</span>
                </button>
                <h1 className="text-2xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  Complete Password Reset
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Paste the single-use verification token sent to your registered admin
                  email and set a new strong password. All active sessions will be
                  signed out immediately.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleTokenResetSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-token-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Registered Admin Email *
                  </label>
                  <input
                    id="reset-token-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Enter registered admin email"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-token-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Single-Use Reset Token *
                  </label>
                  <input
                    id="reset-token-input"
                    type="text"
                    autoComplete="one-time-code"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste verification token from your email"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    New Admin Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-new-password"
                      type={showResetNew ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      onKeyUp={handleCapsLockCheck}
                      placeholder="Min 10 chars, upper, lower, digit & symbol"
                      className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetNew((prev) => !prev)}
                      aria-label={showResetNew ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {showResetNew ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Caps Lock is active.</span>
                    </p>
                  )}
                  <PasswordStrengthMeter password={resetNewPassword} />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-confirm-password"
                      type={showResetConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm((prev) => !prev)}
                      aria-label={
                        showResetConfirm
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {showResetConfirm ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Verifying Token & Updating...'
                      : 'Verify Token & Reset Password'}
                  </span>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => switchView('forgot-request')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B2559] dark:text-slate-400 dark:hover:text-[#E0A82E]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Reset Options</span>
                </button>
                <h1 className="text-2xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  Reset via Verified Google Admin Email
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Choose a strong new password below, then verify ownership of your
                  registered admin email (
                  <span className="font-mono text-xs text-slate-900 dark:text-white">
                    {maskAdminEmail(adminAuthStatus.defaultEmail)}
                  </span>
                  ) through Google Sign-In.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{authError}</span>
                </div>
              )}

              <form
                onSubmit={handleGoogleVerifiedReset}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="google-reset-new-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    New Admin Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="google-reset-new-password"
                      type={showResetNew ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      onKeyUp={handleCapsLockCheck}
                      placeholder="Min 10 chars, upper, lower, digit & symbol"
                      className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetNew((prev) => !prev)}
                      aria-label={showResetNew ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {showResetNew ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Caps Lock is active.</span>
                    </p>
                  )}
                  <PasswordStrengthMeter password={resetNewPassword} />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="google-reset-confirm-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Confirm New Password *
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="google-reset-confirm-password"
                      type={showResetConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetConfirm((prev) => !prev)}
                      aria-label={
                        showResetConfirm
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {showResetConfirm ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Verifying Google Account...'
                      : 'Verify Registered Google Email & Reset Password'}
                  </span>
                </button>
              </form>
            </>
          )
        ) : mfaEnabled ? (
          <>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Two-Factor Verification Required</span>
              </div>
              <h1 className="text-2xl font-semibold text-[#0B2559] dark:text-white">
                Enter 6-Digit Authenticator Code
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Signed in as{' '}
                <span className="font-mono text-xs text-slate-900 dark:text-white">
                  {activeActorEmail}
                </span>
                . Open your authenticator app and enter the current 6-digit code to
                unlock the console.
              </p>
            </div>

            <form onSubmit={handleVerifyMfa} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="mfa-totp-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  6-Digit Authenticator Code *
                </label>
                <input
                  id="mfa-totp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totpInput}
                  onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full px-4 py-2.5 text-center font-mono text-lg tracking-[0.35em] rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
                />
                {mfaError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5">
                    {mfaError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void signOutAdmin()}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229]"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Verify &amp; Unlock Console</span>
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
