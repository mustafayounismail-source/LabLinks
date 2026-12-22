import React, { useState } from 'react';
import { sendPasswordResetEmail, updateProfile } from 'firebase/auth';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { auth } from '../lib/firebase';
import { updateUserContactProfile } from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import type { UserProfile } from '../types/models';

interface AccountProfileModalProps {
  profile: UserProfile;
  onClose: () => void;
  onUpdated: (partial: Pick<UserProfile, 'displayName' | 'phone' | 'whatsapp'>) => void;
  onNotice: (message: string) => void;
}

export function AccountProfileModal({
  profile,
  onClose,
  onUpdated,
  onNotice,
}: AccountProfileModalProps) {
  const { t } = useI18n();
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp || '');
  const [sameAsPhone, setSameAsPhone] = useState(
    Boolean(profile.phone && profile.whatsapp && profile.phone === profile.whatsapp),
  );
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError(t.account.displayNameLabel);
      return;
    }
    const finalPhone = phone.trim();
    const finalWhatsapp = (sameAsPhone ? finalPhone : whatsapp).trim();

    setSaving(true);
    try {
      await updateUserContactProfile({
        uid: profile.uid,
        displayName: trimmedName,
        phone: finalPhone,
        whatsapp: finalWhatsapp,
      });
      if (auth.currentUser && auth.currentUser.displayName !== trimmedName) {
        try {
          await updateProfile(auth.currentUser, { displayName: trimmedName });
        } catch {
          // Non-fatal auth displayName sync failure
        }
      }
      onUpdated({ displayName: trimmedName, phone: finalPhone, whatsapp: finalWhatsapp });
      onNotice(t.account.savedMsg);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.landing.errInvalidCred);
    } finally {
      setSaving(false);
    }
  };

  const handleSendReset = async () => {
    setError(null);
    setResetSent(false);
    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, profile.email);
      setResetSent(true);
      onNotice(t.account.resetSentMsg);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/too-many-requests') {
        setError(t.landing.errTooManyRequests);
      } else {
        setError(err instanceof Error ? err.message.replace('Firebase: ', '') : t.landing.errInvalidCred);
      }
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto clean-scroll shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 id="account-modal-title" className="font-display text-lg font-bold text-slate-900">
              {t.account.modalTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {t.account.modalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg leading-relaxed">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.common.email}
            </label>
            <input
              type="email"
              dir="ltr"
              disabled
              value={profile.email}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.account.displayNameLabel}
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.account.phoneLabel}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.onboarding.whatsappPlaceholder}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  {t.account.whatsappLabel}
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={sameAsPhone}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSameAsPhone(checked);
                      if (checked) setWhatsapp(phone);
                    }}
                    className="accent-teal-600 rounded"
                  />
                  {t.onboarding.sameAsPhone}
                </label>
              </div>
              <input
                type="tel"
                dir="ltr"
                disabled={sameAsPhone}
                value={sameAsPhone ? phone : whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder={t.onboarding.whatsappPlaceholder}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-500 text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500 flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
            {t.account.noSmsNotice}
          </p>

          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-800">{t.account.securityHeading}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={sendingReset}
                onClick={handleSendReset}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {sendingReset ? t.landing.sendingResetBtn : t.account.sendResetLinkBtn}
              </button>
              {resetSent && (
                <span className="text-xs text-teal-700 font-medium">{t.account.resetSentMsg}</span>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? t.account.savingBtn : t.account.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
