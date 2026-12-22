import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  adminCreateLab,
  adminCreateRegion,
  adminDeleteLab,
  adminDeleteOrder,
  adminDeleteRegion,
  adminToggleRegionActive,
  adminUpdateClinicFlags,
  adminUpdateLabFlags,
  adminUpdateUser,
  seedSampleRegionalNetwork,
} from '../lib/firestoreActions';
import { useCurrency, type CurrencyCode } from '../lib/currency';
import { useI18n } from '../lib/i18n';
import { useMarketI18n } from '../lib/marketI18n';
import { AdminMarketModeration } from './AdminMarketModeration';
import {
  LAB_SPECIALTIES,
  ORDER_STATUS_META,
  type DentalClinic,
  type DentalLab,
  type LabImageKey,
  type LabOrder,
  type Region,
  type UserProfile,
  type UserRole,
} from '../types/models';

interface AdminDashboardViewProps {
  profile: UserProfile;
  regions: Region[];
  labs: DentalLab[];
  clinics: DentalClinic[];
  orders: LabOrder[];
  users: UserProfile[];
  onSelectOrder: (order: LabOrder) => void;
  onViewLab: (lab: DentalLab) => void;
  onNotice: (message: string) => void;
}

type AdminSection = 'regions' | 'labs' | 'clinics' | 'orders' | 'users' | 'market';

export function AdminDashboardView({
  profile,
  regions,
  labs,
  clinics,
  orders,
  users,
  onSelectOrder,
  onViewLab,
  onNotice,
}: AdminDashboardViewProps) {
  const { t, statusLabel, specialtyLabel } = useI18n();
  const { mt } = useMarketI18n();
  const { formatPrice, currencies } = useCurrency();
  const [section, setSection] = useState<AdminSection>('regions');
  const [seeding, setSeeding] = useState(false);

  const [regName, setRegName] = useState('');
  const [regCountry, setRegCountry] = useState('United Kingdom');
  const [regCode, setRegCode] = useState('');
  const [regNotes, setRegNotes] = useState('');
  const [addingRegion, setAddingRegion] = useState(false);

  const [labName, setLabName] = useState('');
  const [labRegionId, setLabRegionId] = useState(regions[0]?.id || '');
  const [labCity, setLabCity] = useState('');
  const [labLicense, setLabLicense] = useState('');
  const [labPrice, setLabPrice] = useState(140);
  const [labCurrency, setLabCurrency] = useState<CurrencyCode>('USD');
  const [labTurnaround, setLabTurnaround] = useState(4);
  const [labImage, setLabImage] = useState<LabImageKey>('hero');
  const [labDesc, setLabDesc] = useState('');
  const [labSpecialties, setLabSpecialties] = useState<string[]>([
    'Zirconia & Ceramics',
    'CAD/CAM Milling',
  ]);
  const [addingLab, setAddingLab] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleRegionalNetwork(profile);
      if (res.regionsAdded === 0) {
        onNotice(t.admin.sampleExists);
      } else {
        onNotice(t.admin.sampleLoaded);
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleAddRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regCode.trim()) return;
    setAddingRegion(true);
    try {
      await adminCreateRegion({
        name: regName.trim(),
        country: regCountry.trim() || 'United Kingdom',
        code: regCode.trim(),
        coverageNotes: regNotes.trim(),
      });
      setRegName('');
      setRegCode('');
      setRegNotes('');
      onNotice(t.admin.createRegion);
    } finally {
      setAddingRegion(false);
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetRegion = regions.find((r) => r.id === (labRegionId || regions[0]?.id));
    if (!targetRegion || !labName.trim() || !labCity.trim()) return;
    setAddingLab(true);
    try {
      await adminCreateLab({
        ownerUid: profile.uid,
        name: labName.trim(),
        region: targetRegion,
        city: labCity.trim(),
        licenseNumber: labLicense.trim(),
        specialties: labSpecialties.length > 0 ? labSpecialties : ['Zirconia & Ceramics'],
        turnaroundDays: labTurnaround,
        startingPrice: labPrice,
        currency: labCurrency,
        description: labDesc.trim() || 'Verified dental laboratory managed on LabLinks.',
        imageKey: labImage,
        isVerified: true,
      });
      setLabName('');
      setLabCity('');
      setLabLicense('');
      setLabDesc('');
      onNotice(t.admin.addVerifiedLab);
    } finally {
      setAddingLab(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.admin.kicker}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {t.admin.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.admin.subtitle}</p>
        </div>

        {regions.length === 0 && (
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Database className="w-4 h-4" />
            {seeding ? t.admin.loadingSample : t.admin.loadSample}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-slate-200">
        {[
          { label: t.admin.regions, value: regions.length },
          { label: t.admin.labs, value: labs.length },
          { label: t.admin.clinics, value: clinics.length },
          { label: t.admin.orders, value: orders.length },
          { label: t.admin.users, value: users.length },
        ].map((item) => (
          <div key={item.label} className="p-4">
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto w-fit max-w-full">
        {(
          [
            { key: 'regions', label: `${t.admin.regions} (${regions.length})` },
            { key: 'labs', label: `${t.admin.labs} (${labs.length})` },
            { key: 'clinics', label: `${t.admin.clinics} (${clinics.length})` },
            { key: 'orders', label: `${t.admin.orders} (${orders.length})` },
            { key: 'users', label: `${t.admin.users} (${users.length})` },
            { key: 'market', label: mt.adminSectionTab },
          ] as { key: AdminSection; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSection(tab.key)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              section === tab.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {section === 'regions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddRegion}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900">
              {t.admin.addRegion}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.admin.regionName}
              </label>
              <input
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.admin.code}
                </label>
                <input
                  required
                  dir="ltr"
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value.toUpperCase())}
                  placeholder="IQ-BG"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.admin.country}
                </label>
                <input
                  required
                  value={regCountry}
                  onChange={(e) => setRegCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.admin.coverageNotes}
              </label>
              <textarea
                rows={2}
                value={regNotes}
                onChange={(e) => setRegNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={addingRegion}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.admin.createRegion}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            {regions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">{t.admin.noRegions}</div>
            ) : (
              <div className="divide-y divide-slate-200">
                {regions.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-700" dir="ltr">
                          {r.code}
                        </span>
                        <span>·</span>
                        <span>{r.country}</span>
                        <span>·</span>
                        <span className={r.isActive ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                          {r.isActive ? t.common.active : t.common.paused}
                        </span>
                      </div>
                      <p className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                        {r.name}
                      </p>
                      {r.coverageNotes && (
                        <p className="text-xs text-slate-600 mt-0.5">{r.coverageNotes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void adminToggleRegionActive(r.id, !r.isActive)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {r.isActive ? t.admin.pause : t.admin.activate}
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminDeleteRegion(r.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'labs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddLab}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900">
              {t.admin.registerLab}
            </h2>
            <input
              required
              value={labName}
              onChange={(e) => setLabName(e.target.value)}
              placeholder={t.admin.labName}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={labRegionId || regions[0]?.id || ''}
                onChange={(e) => setLabRegionId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={labCity}
                onChange={(e) => setLabCity(e.target.value)}
                placeholder={t.common.city}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                max={60}
                value={labTurnaround}
                onChange={(e) => setLabTurnaround(Number(e.target.value))}
                placeholder={t.common.days}
                className="px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
              <select
                value={labImage}
                onChange={(e) => setLabImage(e.target.value as LabImageKey)}
                className="px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="hero">Lab</option>
                <option value="crown">Crowns</option>
                <option value="qc">QC</option>
                <option value="desk">Desk</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={50000000}
                value={labPrice}
                onChange={(e) => setLabPrice(Number(e.target.value))}
                placeholder={labCurrency}
                className="px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
              />
              <select
                dir="ltr"
                value={labCurrency}
                onChange={(e) => setLabCurrency(e.target.value as CurrencyCode)}
                className="px-2 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={labLicense}
              onChange={(e) => setLabLicense(e.target.value)}
              placeholder={t.admin.licenseOptional}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="flex flex-wrap gap-1.5">
              {LAB_SPECIALTIES.slice(0, 6).map((s) => {
                const active = labSpecialties.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setLabSpecialties((p) =>
                        p.includes(s) ? p.filter((x) => x !== s) : [...p, s],
                      )
                    }
                    className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                      active
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {specialtyLabel(s)}
                  </button>
                );
              })}
            </div>
            <textarea
              rows={2}
              value={labDesc}
              onChange={(e) => setLabDesc(e.target.value)}
              placeholder={t.admin.capabilitiesPlaceholder}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={addingLab || regions.length === 0}
              className="w-full py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {t.admin.addVerifiedLab}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            {labs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">{t.admin.noLabs}</div>
            ) : (
              <div className="divide-y divide-slate-200">
                {labs.map((lab) => (
                  <div
                    key={lab.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{lab.regionName}</span>
                        <span>·</span>
                        <span>{lab.city}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {formatPrice(lab.startingPrice, lab.currency)} · {lab.turnaroundDays}d
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onViewLab(lab)}
                        className="font-display text-sm font-semibold text-slate-900 hover:text-teal-700 mt-0.5 flex items-center gap-1.5 cursor-pointer text-start"
                      >
                        {lab.name}
                        {lab.isVerified && <CheckCircle2 className="w-4 h-4 text-teal-600" />}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onViewLab(lab)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {t.labs.viewLabBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateLabFlags(lab, profile.uid, {
                            isVerified: !lab.isVerified,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {lab.isVerified ? t.admin.unverify : t.admin.verify}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateLabFlags(lab, profile.uid, {
                            isActive: !lab.isActive,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        {lab.isActive ? t.admin.suspend : t.admin.restore}
                      </button>
                      <button
                        type="button"
                        onClick={() => void adminDeleteLab(lab.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'clinics' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {clinics.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.admin.noClinics}</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {clinics.map((c) => (
                <div
                  key={c.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs text-slate-500">
                      {c.regionName} · {c.city} · {c.practiceType}
                    </p>
                    <p className="font-display text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                      {c.name}
                      {c.isVerified && <CheckCircle2 className="w-4 h-4 text-teal-600" />}
                    </p>
                    <p className="text-xs text-slate-600">
                      {t.admin.leadDentist}: {c.dentistName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void adminUpdateClinicFlags(c.id, { isVerified: !c.isVerified })
                      }
                      className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {c.isVerified ? t.admin.unverify : t.admin.verify}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void adminUpdateClinicFlags(c.id, { isActive: !c.isActive })
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {c.isActive ? t.admin.suspend : t.admin.restore}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.admin.noOrders}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4">{t.orders.colOrder}</th>
                    <th className="py-3 px-4">{t.common.clinic}</th>
                    <th className="py-3 px-4">{t.common.lab}</th>
                    <th className="py-3 px-4">{t.common.status}</th>
                    <th className="py-3 px-4 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                        {o.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{o.clinicName}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{o.labName}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold ${ORDER_STATUS_META[o.status].textClass}`}>
                          {statusLabel(o.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-end space-x-2 rtl:space-x-reverse whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectOrder(o)}
                          className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
                        >
                          {t.admin.manage}
                        </button>
                        <button
                          type="button"
                          onClick={() => void adminDeleteOrder(o.id)}
                          className="text-xs text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          {t.common.delete}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {users.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.admin.noUsers}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4">{t.admin.nameCol}</th>
                    <th className="py-3 px-4">{t.common.email}</th>
                    <th className="py-3 px-4">{t.account.contactCol}</th>
                    <th className="py-3 px-4">{t.common.region}</th>
                    <th className="py-3 px-4">{t.common.role}</th>
                    <th className="py-3 px-4 text-end">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-medium text-slate-900">{u.displayName}</td>
                      <td className="py-3 px-4 text-xs text-slate-600" dir="ltr">
                        {u.email}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 font-mono tabular-nums" dir="ltr">
                        {u.phone || u.whatsapp ? (
                          <div className="space-y-0.5">
                            {u.phone && <div>{u.phone}</div>}
                            {u.whatsapp && u.whatsapp !== u.phone && (
                              <div className="text-teal-700">WA: {u.whatsapp}</div>
                            )}
                            {u.whatsapp && u.whatsapp === u.phone && (
                              <div className="text-[11px] text-teal-700">WA ✓</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{u.regionName || '—'}</td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          disabled={u.uid === profile.uid}
                          onChange={(e) =>
                            void adminUpdateUser(u.uid, { role: e.target.value as UserRole })
                          }
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white disabled:opacity-60"
                        >
                          <option value="clinic">{t.common.clinic}</option>
                          <option value="lab">{t.common.lab}</option>
                          <option value="admin">{t.common.admin}</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          type="button"
                          disabled={u.uid === profile.uid}
                          onClick={() =>
                            void adminUpdateUser(u.uid, { isActive: !u.isActive })
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer disabled:opacity-50 ${
                            u.isActive
                              ? 'text-emerald-700 bg-emerald-50'
                              : 'text-rose-700 bg-rose-50'
                          }`}
                        >
                          {u.isActive ? t.common.active : t.common.suspended}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {section === 'market' && <AdminMarketModeration onNotice={onNotice} />}
    </div>
  );
}
