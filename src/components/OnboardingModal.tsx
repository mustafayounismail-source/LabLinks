import React, { useState } from 'react';
import { Building2, FlaskConical, LogOut } from 'lucide-react';
import { createProfileWithRoleOnboarding } from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import {
  LAB_SPECIALTIES,
  type LabImageKey,
  type Region,
  type UserProfile,
} from '../types/models';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

interface OnboardingModalProps {
  uid: string;
  email: string;
  defaultName: string;
  regions: Region[];
  regionsLoading?: boolean;
  onComplete: (profile: UserProfile) => void;
  onSignOut: () => void;
}

export function OnboardingModal({
  uid,
  email,
  defaultName,
  regions,
  regionsLoading = false,
  onComplete,
  onSignOut,
}: OnboardingModalProps) {
  const { t, specialtyLabel } = useI18n();
  const [role, setRole] = useState<'clinic' | 'lab'>('clinic');
  const [displayName, setDisplayName] = useState(defaultName || email.split('@')[0] || '');
  const [organizationName, setOrganizationName] = useState('');
  const [regionId, setRegionId] = useState(regions[0]?.id || '');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [practiceType, setPracticeType] = useState('General & Restorative Dentistry');
  const [specialties, setSpecialties] = useState<string[]>(['Zirconia & Ceramics']);
  const [turnaroundDays, setTurnaroundDays] = useState(5);
  const [startingPrice, setStartingPrice] = useState(130);
  const [description, setDescription] = useState('');
  const [imageKey, setImageKey] = useState<LabImageKey>('hero');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeRegions = regions.filter((r) => r.isActive);
  const selectedRegion = activeRegions.find((r) => r.id === regionId) || activeRegions[0];

  const toggleSpecialty = (spec: string) => {
    setSpecialties((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec].slice(0, 10),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedRegion) {
      setError(t.onboarding.noRegions);
      return;
    }
    if (organizationName.trim().length < 2 || displayName.trim().length < 2 || city.trim().length < 2) {
      setError('Please enter your name, practice/laboratory name, and city.');
      return;
    }
    setSaving(true);
    try {
      const profile = await createProfileWithRoleOnboarding({
        uid,
        email,
        displayName: displayName.trim(),
        role,
        organizationName: organizationName.trim(),
        region: selectedRegion,
        city: city.trim(),
        phone: phone.trim(),
        whatsapp: (sameAsPhone ? phone : whatsapp).trim(),
        licenseNumber: licenseNumber.trim(),
        practiceType,
        specialties,
        turnaroundDays,
        startingPrice,
        description: description.trim(),
        imageKey,
      });
      onComplete(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-3 shrink-0">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 rtl:rotate-180" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-medium text-teal-700 mb-1">{t.onboarding.kicker}</p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {t.onboarding.title}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              <span dir="ltr" className="inline-block font-medium text-slate-700">
                {email}
              </span>{' '}
              · {t.onboarding.subtitle}
            </p>
          </div>

          {regionsLoading ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-sm text-slate-600 text-center">
              {t.common.loadingWorkspace}
            </div>
          ) : activeRegions.length === 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-900">
              {t.onboarding.noRegions}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('clinic')}
                  className={`p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                    role === 'clinic'
                      ? 'border-teal-600 bg-teal-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <Building2
                    className={`w-5 h-5 mb-2 ${role === 'clinic' ? 'text-teal-700' : 'text-slate-500'}`}
                  />
                  <p className="font-display text-sm font-semibold text-slate-900">
                    {t.onboarding.roleClinicTitle}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{t.onboarding.roleClinicDesc}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('lab')}
                  className={`p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                    role === 'lab'
                      ? 'border-teal-600 bg-teal-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <FlaskConical
                    className={`w-5 h-5 mb-2 ${role === 'lab' ? 'text-teal-700' : 'text-slate-500'}`}
                  />
                  <p className="font-display text-sm font-semibold text-slate-900">
                    {t.onboarding.roleLabTitle}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{t.onboarding.roleLabDesc}</p>
                </button>
              </div>

              <p className="text-xs text-slate-500 -mt-2">{t.onboarding.rolesNotice}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {role === 'clinic' ? t.onboarding.dentistName : t.onboarding.leadContactName}
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {role === 'clinic' ? t.onboarding.clinicName : t.onboarding.labName}
                  </label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.serviceRegion}
                  </label>
                  <select
                    value={selectedRegion?.id || ''}
                    onChange={(e) => setRegionId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                  >
                    {activeRegions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.country}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.city}
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.phonePrivate}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.onboarding.whatsappPlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      {t.onboarding.whatsappPrivate}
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
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.onboarding.licenseId}
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder={t.onboarding.optional}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                />
              </div>

              {role === 'clinic' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.practiceFocus}
                  </label>
                  <input
                    type="text"
                    value={practiceType}
                    onChange={(e) => setPracticeType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-4 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-2">
                      {t.onboarding.specialties}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {LAB_SPECIALTIES.map((spec) => {
                        const active = specialties.includes(spec);
                        return (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => toggleSpecialty(spec)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {specialtyLabel(spec)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t.onboarding.turnaroundDays}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={turnaroundDays}
                        onChange={(e) => setTurnaroundDays(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t.onboarding.startingPrice}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50000000}
                        value={startingPrice}
                        onChange={(e) => setStartingPrice(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t.onboarding.showcasePhoto}
                      </label>
                      <select
                        value={imageKey}
                        onChange={(e) => setImageKey(e.target.value as LabImageKey)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                      >
                        <option value="hero">CAD/CAM Lab</option>
                        <option value="crown">Zirconia Ceramics</option>
                        <option value="qc">Loupe Inspection</option>
                        <option value="desk">Digital Shade Desk</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.onboarding.labOverview}
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t.onboarding.labOverviewPlaceholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {saving ? t.onboarding.savingBtn : t.onboarding.completeBtn}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
