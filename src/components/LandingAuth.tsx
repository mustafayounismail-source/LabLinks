import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { LAB_IMAGE_MAP } from '../types/models';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

interface LandingAuthProps {
  onAuthNotice?: (msg: string) => void;
  onVerifyStatus?: (notice: { kind: 'success' | 'warn' | 'error'; text: string } | null) => void;
}

type LandingSectionId = 'workflow' | 'regions' | 'craft' | 'control';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SECTION_IDS: LandingSectionId[] = ['workflow', 'regions', 'craft', 'control'];

export function LandingAuth({ onAuthNotice, onVerifyStatus }: LandingAuthProps) {
  const { t } = useI18n();
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<LandingSectionId | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id && SECTION_IDS.includes(visible[0].target.id as LandingSectionId)) {
          setActiveSection(visible[0].target.id as LandingSectionId);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: LandingSectionId | 'top' | 'auth-panel') => {
    if (id === 'top') {
      setActiveSection(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    if (id !== 'auth-panel') {
      setActiveSection(id);
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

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

  const navLinks: { id: LandingSectionId; label: string }[] = [
    { id: 'workflow', label: t.nav.workflow },
    { id: 'regions', label: t.nav.regions },
    { id: 'craft', label: t.nav.craftsmanship },
    { id: 'control', label: t.nav.control },
  ];

  return (
    <div id="top" className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Sticky header with reliable smooth-scroll section buttons */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="cursor-pointer whitespace-nowrap shrink-0"
          >
            <BrandMark />
          </button>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-1 text-sm font-medium"
          >
            {navLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-teal-700 bg-teal-50 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => scrollToSection('auth-panel')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.common.signIn}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile horizontal section jump strip */}
      <nav
        aria-label="Mobile landing sections"
        className="md:hidden sticky top-16 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto clean-scroll"
      >
        {navLinks.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-teal-700 bg-teal-50 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <main className="flex-1">
        {/* X (Twitter)-inspired split hero */}
        <section className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row border-b border-slate-200">
          <div className="lg:w-1/2 flex flex-col items-center justify-center px-6 py-12 lg:py-16 bg-white lg:border-e lg:border-slate-100">
            <div className="flex flex-col items-center text-center max-w-md">
              <img
                src="/assets/aistudio/LabLinks-logo_a77770e2.png"
                alt="LabLinks"
                width={224}
                height={224}
                className="w-28 h-28 sm:w-40 sm:h-40 lg:w-56 lg:h-56 object-contain select-none"
              />
              <h1
                dir="ltr"
                className="mt-6 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-none"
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

          <div
            id="auth-panel"
            className="scroll-mt-28 md:scroll-mt-20 lg:w-1/2 flex flex-col items-center justify-center px-6 py-10 lg:px-16 lg:py-16 bg-white"
          >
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
        </section>

        {/* Section 1: Workflow */}
        <section
          id="workflow"
          className="scroll-mt-28 md:scroll-mt-20 bg-slate-50 border-b border-slate-200 py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-12">
              <div className="lg:col-span-6">
                <p className="text-xs font-semibold text-teal-700 mb-2">{t.nav.workflow}</p>
                <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                  {t.landing.heroTitle}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                  {t.landing.heroSubtitle}
                </p>
              </div>
              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200">
                  <img
                    src={LAB_IMAGE_MAP.hero}
                    alt={t.landing.heroImgCaption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5">
                    <p className="text-sm font-semibold text-white">{t.landing.heroImgCaption}</p>
                    <p className="text-xs text-slate-200 mt-0.5">{t.landing.heroImgSub}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { num: '01', title: t.landing.step1Title, body: t.landing.step1Body, icon: MapPin },
                { num: '02', title: t.landing.step2Title, body: t.landing.step2Body, icon: ClipboardList },
                { num: '03', title: t.landing.step3Title, body: t.landing.step3Body, icon: FlaskConical },
                { num: '04', title: t.landing.step4Title, body: t.landing.step4Body, icon: Bell },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                        {step.num}
                      </span>
                      <Icon className="w-4 h-4 text-teal-600" />
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Regions & Ecosystem */}
        <section
          id="regions"
          className="scroll-mt-28 md:scroll-mt-20 bg-white border-b border-slate-200 py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-teal-700 mb-2">{t.nav.regions}</p>
              <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                {t.landing.step1Title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                {t.landing.step1Body}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
                <FlaskConical className="w-5 h-5 text-teal-600 mb-3" />
                <h3 dir="ltr" className="font-display text-base font-bold text-slate-900">
                  Labs
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.landing.card2Title}
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
                <ClipboardList className="w-5 h-5 text-teal-600 mb-3" />
                <h3 dir="ltr" className="font-display text-base font-bold text-slate-900">
                  Cases
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.landing.card1Title}
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
                <ShoppingBag className="w-5 h-5 text-teal-600 mb-3" />
                <h3 dir="ltr" className="font-display text-base font-bold text-slate-900">
                  Dental X Items
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.nav.market}
                </p>
              </div>
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70">
                <Briefcase className="w-5 h-5 text-teal-600 mb-3" />
                <h3 dir="ltr" className="font-display text-base font-bold text-slate-900">
                  Jobs
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {t.nav.jobs}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Craftsmanship & Quality */}
        <section
          id="craft"
          className="scroll-mt-28 md:scroll-mt-20 bg-slate-50 border-b border-slate-200 py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-teal-700 mb-2">{t.nav.craftsmanship}</p>
              <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                {t.landing.craftHeading}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                {t.landing.craftSub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200">
                  <img
                    src={LAB_IMAGE_MAP.desk}
                    alt={t.landing.card1Title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-teal-700 mb-1">{t.landing.card1Tag}</p>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {t.landing.card1Title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {t.landing.card1Body}
                  </p>
                </div>
              </article>

              <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200">
                  <img
                    src={LAB_IMAGE_MAP.crown}
                    alt={t.landing.card2Title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-teal-700 mb-1">{t.landing.card2Tag}</p>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {t.landing.card2Title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {t.landing.card2Body}
                  </p>
                </div>
              </article>

              <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200">
                  <img
                    src={LAB_IMAGE_MAP.qc}
                    alt={t.landing.card3Title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-teal-700 mb-1">{t.landing.card3Tag}</p>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {t.landing.card3Title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {t.landing.card3Body}
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Section 4: Admin Control */}
        <section id="control" className="scroll-mt-28 md:scroll-mt-20 bg-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="bg-slate-900 text-white rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <p className="text-xs text-teal-300 font-semibold mb-2">{t.landing.adminKicker}</p>
                <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">
                  {t.landing.adminHeading}
                </h2>
                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  {t.landing.adminBody}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                    {t.landing.adminFeat1}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                    {t.landing.adminFeat2}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                    {t.landing.adminFeat3}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('auth-panel')}
                className="px-6 py-3 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.landing.getStarted}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <BrandMark />
          <span dir="ltr" className="font-medium text-slate-500">
            Labs · Cases · Market · Job
          </span>
          <p>{t.landing.footerTagline}</p>
        </div>
      </footer>
    </div>
  );
}
