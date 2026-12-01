import React, { useState } from 'react';
import { AlertTriangle, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import { OWNER_SUPER_ADMIN_EMAIL } from '../../utils/adminAccess';
import { verifyTotpCode } from '../../utils/mfa';

function GoogleLogoIcon() {
  return (
    <svg
      className="w-5 h-5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.41v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.33a7.21 7.21 0 0 1 0-4.66V6.58H1.41a12 12 0 0 0 0 10.84l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.41 6.58l3.99 3.09A7.15 7.15 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export function AdminAuthGate() {
  const {
    adminSessionMode,
    authChecking,
    adminAccessError,
    clearAdminAccessError,
    mfaEnabled,
    mfaSecret,
    signInWithGoogleAdmin,
    completeMfaChallenge,
    signOutAdmin,
  } = useAdvisory();

  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  // Real TOTP 2FA challenge state (only shown if admin explicitly enabled 2FA)
  const [totpInput, setTotpInput] = useState('');
  const [mfaError, setMfaError] = useState<string | null>(null);

  const visibleError = authError || adminAccessError;

  const handleGoogleLogin = async () => {
    setAuthError(null);
    clearAdminAccessError();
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
      <div className="w-full max-w-sm bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm">
        {adminSessionMode === 'none' ? (
          <>
            <div className="space-y-1.5 text-center">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B2559]/10 dark:bg-[#C8921F]/15 text-[#0B2559] dark:text-[#E0A82E] mx-auto">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h1 className="text-lg font-semibold text-[#0B2559] dark:text-white">
                TiyaSo Admin Console
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restricted to authorized administrators only.
              </p>
            </div>

            {visibleError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
              >
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{visibleError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loadingGoogle || authChecking}
              className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-slate-900 dark:text-white text-sm font-semibold shadow-xs transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-3 cursor-pointer"
            >
              <GoogleLogoIcon />
              <span>
                {loadingGoogle || authChecking
                  ? 'Verifying authorization...'
                  : 'Sign in with Google'}
              </span>
            </button>

            <p className="text-[11px] leading-relaxed text-center text-slate-500 dark:text-slate-400">
              Only the Super Admin (
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {OWNER_SUPER_ADMIN_EMAIL}
              </span>
              ) and emails explicitly approved in Admin Access can sign in.
            </p>
          </>
        ) : mfaEnabled ? (
          <>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Two-Factor Verification Required</span>
              </div>
              <h1 className="text-xl font-semibold text-[#0B2559] dark:text-white">
                Enter 6-Digit Authenticator Code
              </h1>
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229]"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Verify &amp; Unlock</span>
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
