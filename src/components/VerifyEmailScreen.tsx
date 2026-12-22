import { useEffect, useState } from 'react';
import { reload, sendEmailVerification, type User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { auth } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

interface VerifyEmailScreenProps {
  user: User;
  initialNotice?: { kind: 'success' | 'warn' | 'error'; text: string } | null;
  onVerified: () => void;
  onSignOut: () => void;
}

const RESEND_COOLDOWN_SEC = 60;
const SENDER_ADDRESS = `noreply@${firebaseConfig.authDomain}`;

export function VerifyEmailScreen({
  user,
  initialNotice = null,
  onVerified,
  onSignOut,
}: VerifyEmailScreenProps) {
  const { t } = useI18n();
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState<{ kind: 'success' | 'warn' | 'error'; text: string } | null>(
    initialNotice,
  );

  useEffect(() => {
    if (initialNotice) setNotice(initialNotice);
  }, [initialNotice]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleCheckVerified = async () => {
    setNotice(null);
    setChecking(true);
    try {
      await reload(user);
      if (auth.currentUser?.emailVerified) {
        onVerified();
      } else {
        setNotice({ kind: 'warn', text: t.verify.notVerifiedYet });
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setNotice({
        kind: 'error',
        text:
          code === 'auth/too-many-requests'
            ? t.landing.errTooManyRequests
            : err instanceof Error
              ? err.message.replace('Firebase: ', '')
              : t.verify.notVerifiedYet,
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || sending) return;
    setNotice(null);
    setSending(true);
    try {
      // Use English default template to reduce Yahoo/Outlook spam filtering on firebaseapp.com
      auth.languageCode = 'en';
      await sendEmailVerification(user);
      setCooldown(RESEND_COOLDOWN_SEC);
      setNotice({ kind: 'success', text: t.verify.sentBody });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/too-many-requests') {
        setCooldown(RESEND_COOLDOWN_SEC);
        setNotice({ kind: 'error', text: t.landing.errTooManyRequests });
      } else {
        setNotice({
          kind: 'error',
          text: err instanceof Error ? err.message.replace('Firebase: ', '') : t.verify.sentBody,
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-7 sm:p-8 text-center">
        <div className="flex items-center justify-between mb-6">
          <BrandMark />
          <LanguageSwitcher compact />
        </div>

        <div className="w-11 h-11 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-4">
          <Mail className="w-5 h-5" />
        </div>

        <h1 className="font-display text-xl font-bold text-slate-900">{t.verify.title}</h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {t.verify.bodyPrefix}{' '}
          <strong dir="ltr" className="inline-block font-semibold text-slate-900 break-all">
            {user.email}
          </strong>
          {' — '}
          {t.verify.bodySuffix}
        </p>

        {notice && (
          <div
            role="status"
            className={`mt-4 px-3.5 py-2.5 rounded-lg border text-xs leading-relaxed text-start flex items-start gap-2 ${
              notice.kind === 'success'
                ? 'bg-teal-50 border-teal-200 text-teal-900'
                : notice.kind === 'warn'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {notice.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-teal-700" />
            ) : (
              <AlertCircle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  notice.kind === 'warn' ? 'text-amber-700' : 'text-rose-700'
                }`}
              />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        <div className="mt-4 px-3.5 py-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed text-start space-y-1">
          <p>{t.verify.spamHint}</p>
          <p className="text-slate-500">
            {t.verify.senderLabel}{' '}
            <code
              dir="ltr"
              className="inline-block font-mono text-[11px] font-semibold text-slate-800 bg-white px-1.5 py-0.5 rounded border border-slate-200 break-all"
            >
              {SENDER_ADDRESS}
            </code>
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheckVerified}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
          >
            {checking && <RefreshCw className="w-4 h-4 animate-spin" />}
            {checking ? t.verify.checkingBtn : t.verify.continueBtn}
          </button>
          <button
            type="button"
            disabled={sending || cooldown > 0}
            onClick={handleResend}
            className="w-full py-2 px-4 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg cursor-pointer transition-colors"
          >
            {sending
              ? t.verify.sendingBtn
              : cooldown > 0
                ? `${t.verify.resendBtn} (${cooldown}s)`
                : t.verify.resendBtn}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs text-slate-500 hover:text-slate-800 mt-2 cursor-pointer"
          >
            {t.common.signOut}
          </button>
        </div>
      </div>
    </div>
  );
}
