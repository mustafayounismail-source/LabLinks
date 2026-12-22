import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  MessageSquare,
  Plus,
  Search,
} from 'lucide-react';
import { useCurrency } from '../lib/currency';
import { useI18n } from '../lib/i18n';
import {
  LAB_IMAGE_MAP,
  LAB_SPECIALTIES,
  type DentalLab,
  type Region,
  type UserProfile,
} from '../types/models';

interface LabsDirectoryViewProps {
  profile: UserProfile;
  regions: Region[];
  labs: DentalLab[];
  onViewLab: (lab: DentalLab) => void;
  onOrderLab: (lab: DentalLab) => void;
  onMessageLab: (lab: DentalLab) => void;
  onGoToAdmin?: () => void;
}

export function LabsDirectoryView({
  profile,
  regions,
  labs,
  onViewLab,
  onOrderLab,
  onMessageLab,
  onGoToAdmin,
}: LabsDirectoryViewProps) {
  const { t, specialtyLabel } = useI18n();
  const { formatPrice } = useCurrency();
  const [regionFilter, setRegionFilter] = useState<string>(
    profile.role === 'clinic' && profile.regionId ? profile.regionId : 'all',
  );
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const visibleLabs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return labs.filter((lab) => {
      if (!lab.isActive && profile.role !== 'admin' && lab.ownerUid !== profile.uid) {
        return false;
      }
      if (regionFilter !== 'all' && lab.regionId !== regionFilter) return false;
      if (specialtyFilter !== 'all' && !lab.specialties.includes(specialtyFilter)) {
        return false;
      }
      if (verifiedOnly && !lab.isVerified) return false;
      if (q) {
        const hay = `${lab.name} ${lab.city} ${lab.regionName} ${lab.description} ${lab.specialties.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [labs, regionFilter, specialtyFilter, verifiedOnly, searchTerm, profile]);

  const activeRegions = regions.filter((r) => r.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {t.labs.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.labs.subtitle}</p>
        </div>
        {profile.regionId && (
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0 self-start">
            <button
              type="button"
              onClick={() => setRegionFilter(profile.regionId)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                regionFilter === profile.regionId
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.labs.myRegion} ({profile.regionName})
            </button>
            <button
              type="button"
              onClick={() => setRegionFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                regionFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.labs.allRegions}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.labs.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
          >
            <option value="all">
              {t.labs.allRegions} ({activeRegions.length})
            </option>
            {activeRegions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} — {r.country}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
          >
            <option value="all">{t.labs.allSpecialties}</option>
            {LAB_SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {specialtyLabel(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-1 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              verifiedOnly
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {t.common.verified}
          </button>
        </div>
      </div>

      {visibleLabs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <FlaskConical className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.labs.noLabsTitle}
          </h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {labs.length === 0 ? t.labs.noLabsEmpty : t.labs.noLabsFiltered}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {regionFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setRegionFilter('all');
                  setSpecialtyFilter('all');
                  setVerifiedOnly(false);
                  setSearchTerm('');
                }}
                className="px-4 py-2 text-sm font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors cursor-pointer"
              >
                {t.labs.showAllRegions}
              </button>
            )}
            {profile.role === 'admin' && labs.length === 0 && onGoToAdmin && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors cursor-pointer"
              >
                {t.labs.openAdmin}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleLabs.map((lab) => {
            const imgSrc = lab.imageKey !== 'none' ? LAB_IMAGE_MAP[lab.imageKey] : null;
            return (
              <article
                key={lab.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onViewLab(lab)}
                  className="aspect-[16/10] bg-slate-100 relative overflow-hidden block w-full text-start cursor-pointer group"
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={lab.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                      <FlaskConical className="w-10 h-10" />
                    </div>
                  )}
                </button>

                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>{lab.regionName}</span>
                    <span>·</span>
                    <span>{lab.city}</span>
                    {lab.isVerified && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.common.verified}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewLab(lab)}
                    className="font-display text-base font-semibold text-slate-900 hover:text-teal-700 transition-colors text-start cursor-pointer"
                  >
                    {lab.name}
                  </button>
                  <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1">
                    {lab.description}
                  </p>

                  <p className="text-xs text-slate-500 mt-3 line-clamp-1">
                    {lab.specialties.map((s) => specialtyLabel(s)).join(' · ')}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-mono tabular-nums">
                      {t.common.from}{' '}
                      <strong className="text-slate-900">
                        {formatPrice(lab.startingPrice, lab.currency)}
                      </strong>
                    </span>
                    <span className="font-mono tabular-nums">
                      {lab.turnaroundDays} {t.labs.dayTurnaround}
                    </span>
                  </div>

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => onViewLab(lab)}
                      className="w-full py-1.5 px-3 text-xs font-medium text-teal-700 bg-teal-50/70 hover:bg-teal-50 border border-teal-200/70 rounded-lg transition-colors cursor-pointer"
                    >
                      {t.labs.viewLabBtn}
                    </button>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onMessageLab(lab)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {t.labs.messageBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOrderLab(lab)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t.labs.placeOrderBtn}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
