import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { LanguageSwitcher } from './LanguageSwitcher';

interface LandingAuthProps {
  onAuthNotice?: (msg: string) => void;
  onVerifyStatus?: (notice: { kind: 'success' | 'warn' | 'error'; text: string } | null) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LandingAuth({ onAuthNotice, onVerifyStatus }: LandingAuthProps) {
  const { t } = useI18n();
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : '';
    if (code === 'auth/operation-not-allowed') return t.landing.errEmailDisabled;
    if (code === 'auth/email-already-in-use') return t.landing.errEmailInUse;
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return t.landing.errInvalidCred;
    }
    if (code === 'auth/weak-password') return t.landing.errWeakPass;
    if (code === 'auth/too-many-requests') return t.landing.errTooManyRequests;
    if (code === 'auth/invalid-email') return t.landing.errInvalidEmailPass;
    if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
      return t.landing.errPopupClosed;
    }
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      return t.landing.errUnauthorizedDomain;
    }
    return msg ? msg.replace('Firebase: ', '') : t.landing.errInvalidCred;
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthNotice?.(t.common.signIn);
    } catch (err: unknown) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const trimmedEmail = email.trim();

    if (authMode === 'reset') {
      if (!EMAIL_PATTERN.test(trimmedEmail)) {
        setError(t.landing.errInvalidEmailPass);
        return;
      }
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfo(t.landing.resetSentMsg);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        // Avoid revealing whether an email exists on password reset
        if (code === 'auth/user-not-found') {
          setInfo(t.landing.resetSentMsg);
        } else {
          setError(mapAuthError(err));
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail) || password.length < 6) {
      setError(t.landing.errInvalidEmailPass);
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'signup') {
        auth.languageCode = 'en';
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        try {
          await sendEmailVerification(cred.user);
          onVerifyStatus?.({ kind: 'success', text: t.verify.sentBody });
        } catch (verifyErr: unknown) {
          console.error('Initial verification email error:', verifyErr);
          const vCode = (verifyErr as { code?: string })?.code || '';
          const vMsg =
            vCode === 'auth/too-many-requests'
              ? t.landing.errTooManyRequests
              : verifyErr instanceof Error
                ? `${verifyErr.message.replace('Firebase: ', '')}`
                : t.verify.notVerifiedYet;
          onVerifyStatus?.({ kind: 'error', text: vMsg });
        }
        setInfo(t.verify.sentBody);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err: unknown) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: 'signin' | 'signup' | 'reset') => {
    setAuthMode(next);
    setError(null);
    setInfo(null);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left brand showcase — iconic X-style centered mark */}
        <div className="relative lg:w-1/2 flex flex-col items-center justify-center px-6 pt-12 pb-6 lg:py-16 bg-white lg:border-e lg:border-slate-100">
          <div className="absolute top-4 end-4 lg:hidden">
            <LanguageSwitcher compact />
          </div>

          <div className="flex flex-col items-center text-center max-w-md">
            <img
              src="/assets/aistudio/LabLinks-logo_a77770e2.png"
              alt="LabLinks"
              width={240}
              height={240}
              className="w-24 h-24 sm:w-36 sm:h-36 lg:w-56 lg:h-56 object-contain select-none"
            />
            <h1
              dir="ltr"
              className="mt-5 lg:mt-7 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-none"
            >
              LabLinks
            </h1>
            <p
              dir="ltr"
              className="mt-3 text-lg sm:text-xl font-semibold text-teal-600 tracking-tight"
            >
              Everything Dental. One Platform.
            </p>
            <p
              dir="ltr"
              className="mt-2 text-sm sm:text-base font-medium text-slate-500 tracking-wide"
            >
              Labs · Cases · Market · Job
            </p>
          </div>
        </div>

        {/* Right auth column — X-style crisp rounded controls */}
        <div className="relative lg:w-1/2 flex flex-col items-center justify-center px-6 py-8 lg:px-16 lg:py-16 bg-white">
          <div className="hidden lg:block absolute top-6 end-8">
            <LanguageSwitcher compact />
          </div>

          <div className="w-full max-w-[380px]">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {authMode === 'reset'
                ? t.landing.resetTitle
                : authMode === 'signin'
                  ? t.landing.authTitleSignIn
                  : t.landing.authTitleSignUp}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {authMode === 'reset' ? t.landing.resetSubtitle : t.landing.authSubtitle}
            </p>

            {error && (
              <div className="mt-5 px-4 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl leading-relaxed">
                {error}
              </div>
            )}

            {info && (
              <div className="mt-5 px-4 py-2.5 text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-xl leading-relaxed">
                {info}
              </div>
            )}

            {authMode !== 'reset' && (
              <div className="mt-6">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-full transition-colors whitespace-nowrap cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1H12v2.9h5.35c-.23 1.5-1.74 4.4-5.35 4.4a6.2 6.2 0 1 1 0-12.4c1.77 0 2.96.76 3.64 1.4l2.48-2.4A9.4 9.4 0 0 0 12 2.5a9.5 9.5 0 1 0 0 19c5.48 0 9.1-3.85 9.1-9.27 0-.62-.07-1.1-.15-1.13Z"
                    />
                  </svg>
                  {loading
                    ? t.landing.connecting
                    : authMode === 'signin'
                      ? t.landing.continueGoogle
                      : t.landing.signUpGoogle}
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                    {t.landing.orDivider}
                  </span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>
              </div>
            )}

            <form
              onSubmit={handleEmailSubmit}
              className={`space-y-3.5 ${authMode === 'reset' ? 'mt-6' : ''}`}
            >
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.landing.fullName}
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Sarah Mitchell"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.landing.emailAddress}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@yahoo.com / gmail.com / outlook.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  required
                />
                {authMode !== 'reset' && (
                  <p className="text-[11px] text-slate-500 mt-1">{t.landing.anyEmailHint}</p>
                )}
              </div>

              {authMode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {t.landing.password}
                    </label>
                    {authMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        {t.landing.forgotPassword}
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    dir="ltr"
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.landing.passwordPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-60 rounded-full transition-colors cursor-pointer ${
                  authMode === 'reset'
                    ? 'text-white bg-teal-600 hover:bg-teal-700'
                    : 'text-white bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {authMode === 'reset'
                  ? loading
                    ? t.landing.sendingResetBtn
                    : t.landing.sendResetBtn
                  : authMode === 'signin'
                    ? t.landing.signInEmail
                    : t.landing.createAccount}
              </button>

              {authMode === 'reset' && (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  {t.landing.backToSignIn}
                </button>
              )}
            </form>

            {authMode !== 'reset' && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2.5">
                  {authMode === 'signin' ? t.common.signUp : t.common.signIn}
                </p>
                <button
                  type="button"
                  onClick={() => switchMode(authMode === 'signin' ? 'signup' : 'signin')}
                  className="w-full py-2.5 px-5 text-sm font-semibold text-teal-700 bg-white border border-slate-300 hover:bg-teal-50 hover:border-teal-300 rounded-full transition-colors cursor-pointer"
                >
                  {authMode === 'signin' ? t.landing.createAccount : t.common.signIn}
                </button>
              </div>
            )}

            <p className="mt-5 text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
              <span>{t.landing.rbacNotice}</span>
            </p>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-100 bg-white px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-500">
          <span dir="ltr" className="font-semibold text-slate-700">
            LabLinks
          </span>
          <span dir="ltr">Labs · Cases · Market · Job</span>
          <span>{t.landing.footerTagline}</span>
        </div>
      </footer>
    </div>
  );
}
