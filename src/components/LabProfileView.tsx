import React, { useEffect, useMemo, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FlaskConical,
  ImagePlus,
  Link as LinkIcon,
  MessageSquare,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  addLabGalleryPhoto,
  deleteLabGalleryPhoto,
  saveLabPriceList,
  updateLabDetails,
} from '../lib/firestoreActions';
import { normalizeCurrency, useCurrency, type CurrencyCode } from '../lib/currency';
import { useI18n } from '../lib/i18n';
import {
  LAB_IMAGE_MAP,
  LAB_SPECIALTIES,
  RESTORATION_DEFAULTS,
  RESTORATION_TYPES,
  formatRelativeTime,
  priceItemIdForType,
  type DentalLab,
  type LabGalleryPhoto,
  type LabImageKey,
  type LabPriceItem,
  type RestorationType,
  type UserProfile,
} from '../types/models';

interface LabProfileViewProps {
  lab: DentalLab;
  profile: UserProfile;
  onBack: () => void;
  onOrderLab: (lab: DentalLab, restorationType?: RestorationType) => void;
  onMessageLab: (lab: DentalLab) => void;
  onNotice: (message: string) => void;
}

type ProfileTab = 'prices' | 'gallery' | 'about';

interface DraftPriceRow {
  restorationType: RestorationType;
  price: string;
  turnaroundDays: string;
  material: string;
  notes: string;
  available: boolean;
}

function getMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image failed to load'));
      el.src = objectUrl;
    });

    const maxAttempts = [
      { maxWidth: 960, quality: 0.78 },
      { maxWidth: 800, quality: 0.68 },
      { maxWidth: 640, quality: 0.58 },
      { maxWidth: 520, quality: 0.5 },
    ];

    for (const attempt of maxAttempts) {
      const scale = img.width > attempt.maxWidth ? attempt.maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (dataUrl.length <= 340000) {
        return dataUrl;
      }
    }

    throw new Error('Image exceeds size limit after compression');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function LabProfileView({
  lab,
  profile,
  onBack,
  onOrderLab,
  onMessageLab,
  onNotice,
}: LabProfileViewProps) {
  const { t, restorationLabel, specialtyLabel } = useI18n();
  const { currency: displayCurrency, currencies, formatPrice, formatNative } = useCurrency();

  const canManage = profile.role === 'admin' || lab.ownerUid === profile.uid;
  const labNativeCurrency = normalizeCurrency(lab.currency);

  const [tab, setTab] = useState<ProfileTab>('prices');
  const [priceItems, setPriceItems] = useState<LabPriceItem[]>([]);
  const [pricesLoaded, setPricesLoaded] = useState(false);
  const [gallery, setGallery] = useState<LabGalleryPhoto[]>([]);

  // Price list draft state (standardized 8 rows across ALL labs)
  const [priceCurrency, setPriceCurrency] = useState<CurrencyCode>(labNativeCurrency);
  const [draftRows, setDraftRows] = useState<DraftPriceRow[]>([]);
  const [savingPrices, setSavingPrices] = useState(false);
  const [priceFeedback, setPriceFeedback] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const priceFormInitializedRef = useRef<string | null>(null);

  // Gallery upload state
  const [photoCategoryFilter, setPhotoCategoryFilter] = useState<'all' | RestorationType>('all');
  const [showAddPhoto, setShowAddPhoto] = useState(false);
  const [photoSource, setPhotoSource] = useState<'upload' | 'url'>('upload');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState<RestorationType>('Zirconia Crown');
  const [photoCaption, setPhotoCaption] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<LabGalleryPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // About edit state
  const [editName, setEditName] = useState(lab.name);
  const [editCity, setEditCity] = useState(lab.city);
  const [editLicense, setEditLicense] = useState(lab.licenseNumber);
  const [editTurnaround, setEditTurnaround] = useState(lab.turnaroundDays);
  const [editCurrency, setEditCurrency] = useState<CurrencyCode>(labNativeCurrency);
  const [editImageKey, setEditImageKey] = useState<LabImageKey>(lab.imageKey);
  const [editDesc, setEditDesc] = useState(lab.description);
  const [editSpecs, setEditSpecs] = useState<string[]>(lab.specialties || []);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    setEditName(lab.name);
    setEditCity(lab.city);
    setEditLicense(lab.licenseNumber);
    setEditTurnaround(lab.turnaroundDays);
    setEditCurrency(normalizeCurrency(lab.currency));
    setEditImageKey(lab.imageKey);
    setEditDesc(lab.description);
    setEditSpecs(lab.specialties || []);
  }, [lab]);

  // Real-time subscription to standardized price list subcollection
  useEffect(() => {
    const path = `labs/${lab.id}/priceList`;
    const q = query(collection(db, path), limit(30));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LabPriceItem);
        setPriceItems(list);
        setPricesLoaded(true);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [lab.id]);

  // Real-time subscription to gallery subcollection
  useEffect(() => {
    const path = `labs/${lab.id}/gallery`;
    const q = query(collection(db, path), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as LabGalleryPhoto)
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setGallery(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [lab.id]);

  // Reset form initialization when switching labs
  useEffect(() => {
    priceFormInitializedRef.current = null;
    setPricesLoaded(false);
    setPriceFeedback(null);
    setPriceError(null);
  }, [lab.id]);

  // Hydrate standardized 8-row price form once snapshot arrives
  useEffect(() => {
    if (!pricesLoaded) return;
    if (priceFormInitializedRef.current === lab.id) return;
    priceFormInitializedRef.current = lab.id;

    const byId = new Map(priceItems.map((item) => [item.id, item]));
    const detectedCurrency = priceItems[0]?.currency
      ? normalizeCurrency(priceItems[0].currency)
      : labNativeCurrency;
    setPriceCurrency(detectedCurrency);

    const rows: DraftPriceRow[] = RESTORATION_TYPES.map((type) => {
      const existing = byId.get(priceItemIdForType(type));
      return {
        restorationType: type,
        price: existing && existing.price > 0 ? String(existing.price) : '',
        turnaroundDays: String(existing?.turnaroundDays ?? lab.turnaroundDays ?? 5),
        material: existing?.material ?? RESTORATION_DEFAULTS[type].material,
        notes: existing?.notes ?? '',
        available: existing ? existing.available : true,
      };
    });
    setDraftRows(rows);
  }, [pricesLoaded, priceItems, lab.id, lab.turnaroundDays, labNativeCurrency]);

  const priceByType = useMemo(() => {
    const map = new Map<RestorationType, LabPriceItem>();
    priceItems.forEach((item) => {
      map.set(item.restorationType, item);
    });
    return map;
  }, [priceItems]);

  const heroImgSrc =
    lab.imageKey !== 'none' ? LAB_IMAGE_MAP[lab.imageKey] : gallery[0]?.imageUrl || null;

  const filteredGallery = useMemo(() => {
    if (photoCategoryFilter === 'all') return gallery;
    return gallery.filter((p) => p.category === photoCategoryFilter);
  }, [gallery, photoCategoryFilter]);

  const galleryCategories = useMemo(() => {
    const set = new Set<RestorationType>();
    gallery.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [gallery]);

  const updateRow = (index: number, patch: Partial<DraftPriceRow>) => {
    setDraftRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const handleSavePrices = async (e: React.FormEvent) => {
    e.preventDefault();
    setPriceFeedback(null);
    setPriceError(null);
    setSavingPrices(true);
    try {
      await saveLabPriceList({
        labId: lab.id,
        currency: priceCurrency,
        items: draftRows.map((row) => ({
          restorationType: row.restorationType,
          price: Number(row.price) || 0,
          turnaroundDays: Number(row.turnaroundDays) || lab.turnaroundDays || 5,
          material: row.material.trim() || RESTORATION_DEFAULTS[row.restorationType].material,
          notes: row.notes.trim(),
          available: row.available,
        })),
      });
      setPriceFeedback(t.labProfile.pricesSavedMsg);
      onNotice(t.labProfile.pricesSavedMsg);
    } catch (err) {
      setPriceError(err instanceof Error ? err.message : 'Unable to save price list.');
    } finally {
      setSavingPrices(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError(t.labProfile.photoTooLargeMsg);
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch {
      setPhotoError(t.labProfile.photoTooLargeMsg);
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhotoError(null);
    const finalUrl = photoSource === 'upload' ? photoDataUrl : photoUrlInput.trim();
    if (!finalUrl || finalUrl.length < 5) {
      setPhotoError(t.labProfile.photoTooLargeMsg);
      return;
    }
    if (!photoTitle.trim()) {
      setPhotoError(t.labProfile.photoTitleLabel);
      return;
    }
    if (photoSource === 'url' && !/^https?:\/\//i.test(finalUrl)) {
      setPhotoError('Use a valid https:// image URL.');
      return;
    }

    setUploadingPhoto(true);
    try {
      await addLabGalleryPhoto({
        labId: lab.id,
        ownerUid: profile.uid,
        title: photoTitle.trim(),
        caption: photoCaption.trim(),
        category: photoCategory,
        imageUrl: finalUrl,
      });
      setPhotoTitle('');
      setPhotoCaption('');
      setPhotoUrlInput('');
      setPhotoDataUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowAddPhoto(false);
      onNotice(t.labProfile.photoAddedMsg);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : t.labProfile.photoTooLargeMsg);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    try {
      await deleteLabGalleryPhoto(lab.id, photoId);
      if (lightboxPhoto?.id === photoId) setLightboxPhoto(null);
      onNotice(t.labProfile.photoDeletedMsg);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : 'Unable to delete photo.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setProfileError(null);
    setSavingProfile(true);
    try {
      await updateLabDetails({
        labId: lab.id,
        name: editName.trim() || lab.name,
        city: editCity.trim() || lab.city,
        licenseNumber: editLicense.trim(),
        specialties: editSpecs.length > 0 ? editSpecs : ['Zirconia & Ceramics'],
        turnaroundDays: Number(editTurnaround) || lab.turnaroundDays,
        currency: editCurrency,
        description: editDesc.trim(),
        imageKey: editImageKey,
      });
      setProfileFeedback(t.labProfile.profileSavedMsg);
      onNotice(t.labProfile.profileSavedMsg);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const activeCurrencyDiffers = labNativeCurrency !== displayCurrency;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {t.labProfile.backToDirectory}
        </button>
        {canManage && (
          <span className="text-xs font-medium text-teal-700">{t.labProfile.ownerBadge}</span>
        )}
      </div>

      {/* Lab header card */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[240px] bg-slate-100 relative overflow-hidden">
          {heroImgSrc ? (
            <img
              src={heroImgSrc}
              alt={lab.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <FlaskConical className="w-12 h-12" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 lg:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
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
              {lab.licenseNumber && (
                <>
                  <span>·</span>
                  <span className="font-mono" dir="ltr">
                    {lab.licenseNumber}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              {lab.name}
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{lab.description}</p>

            {lab.specialties.length > 0 && (
              <p className="text-xs text-slate-500 mt-3">
                {lab.specialties.map((s) => specialtyLabel(s)).join(' · ')}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-xs text-slate-500">{t.labProfile.startingFromLabel}</p>
                <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatPrice(lab.startingPrice, lab.currency)}
                </p>
                {activeCurrencyDiffers && (
                  <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {formatNative(lab.startingPrice, lab.currency)}
                  </p>
                )}
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <p className="text-xs text-slate-500">{t.labProfile.turnaroundLabel}</p>
                <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {lab.turnaroundDays} {t.common.days}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onMessageLab(lab)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {t.labs.messageBtn}
              </button>
              <button
                type="button"
                onClick={() => onOrderLab(lab)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.labs.placeOrderBtn}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Segmented tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit max-w-full overflow-x-auto">
        {(
          [
            { key: 'prices', label: t.labProfile.tabPrices },
            { key: 'gallery', label: `${t.labProfile.tabGallery} (${gallery.length})` },
            { key: 'about', label: t.labProfile.tabAbout },
          ] as { key: ProfileTab; label: string }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Standardized Price List */}
      {tab === 'prices' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {t.labProfile.priceListTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {canManage
                  ? t.labProfile.priceListSubtitleOwner
                  : t.labProfile.priceListSubtitleViewer}
              </p>
            </div>

            {canManage ? (
              <label className="inline-flex items-center gap-2 shrink-0 self-start">
                <span className="text-xs font-medium text-slate-600">
                  {t.labProfile.baseCurrencyLabel}
                </span>
                <select
                  dir="ltr"
                  value={priceCurrency}
                  onChange={(e) => setPriceCurrency(e.target.value as CurrencyCode)}
                  className="px-3 py-1.5 text-xs font-mono font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="text-xs text-slate-500 font-mono tabular-nums shrink-0" dir="ltr">
                {displayCurrency}
                {activeCurrencyDiffers ? ` · ${t.labProfile.labRateNote} ${labNativeCurrency}` : ''}
              </div>
            )}
          </div>

          {canManage ? (
            <form onSubmit={handleSavePrices}>
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">{t.labProfile.colItem}</th>
                      <th className="py-3 px-3 min-w-[160px]">{t.labProfile.colMaterial}</th>
                      <th className="py-3 px-3 min-w-[130px]">
                        {t.labProfile.colPrice} ({priceCurrency})
                      </th>
                      <th className="py-3 px-3 w-24">{t.labProfile.colTurnaround}</th>
                      <th className="py-3 px-3 min-w-[160px]">{t.labProfile.colNotes}</th>
                      <th className="py-3 px-4 text-center">{t.labProfile.colAvailable}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {draftRows.map((row, idx) => (
                      <tr key={row.restorationType} className={row.available ? '' : 'bg-slate-50/70'}>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {restorationLabel(row.restorationType)}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            maxLength={120}
                            value={row.material}
                            onChange={(e) => updateRow(idx, { material: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={0}
                            max={50000000}
                            step="any"
                            dir="ltr"
                            value={row.price}
                            onChange={(e) => updateRow(idx, { price: e.target.value })}
                            placeholder="0"
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={1}
                            max={60}
                            dir="ltr"
                            value={row.turnaroundDays}
                            onChange={(e) => updateRow(idx, { turnaroundDays: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            maxLength={300}
                            value={row.notes}
                            onChange={(e) => updateRow(idx, { notes: e.target.value })}
                            placeholder="—"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={row.available}
                            onChange={(e) => updateRow(idx, { available: e.target.checked })}
                            className="w-4 h-4 accent-teal-600 cursor-pointer"
                            aria-label={`${row.restorationType} ${t.labProfile.colAvailable}`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(priceFeedback || priceError) && (
                <div className="px-5 pt-4">
                  {priceFeedback && (
                    <div className="px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      {priceFeedback}
                    </div>
                  )}
                  {priceError && (
                    <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                      {priceError}
                    </div>
                  )}
                </div>
              )}

              <div className="p-5 border-t border-slate-200 mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
                <p className="text-xs text-slate-500">
                  {t.labProfile.convertedHint}{' '}
                  <strong className="font-mono text-slate-800">{priceCurrency}</strong>.
                </p>
                <button
                  type="submit"
                  disabled={savingPrices}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingPrices ? t.labProfile.savingPricesBtn : t.labProfile.savePricesBtn}
                </button>
              </div>
            </form>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">{t.labProfile.colItem}</th>
                    <th className="py-3 px-4">{t.labProfile.colMaterial}</th>
                    <th className="py-3 px-4">{t.labProfile.colTurnaround}</th>
                    <th className="py-3 px-4">{t.labProfile.colNotes}</th>
                    <th className="py-3 px-4 text-end">{t.labProfile.colPrice}</th>
                    <th className="py-3 px-5 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {RESTORATION_TYPES.map((rt) => {
                    const item = priceByType.get(rt);
                    const isAvailable = item ? item.available : true;
                    const hasPrice = Boolean(item && item.price > 0);
                    const sourceCurrency = item?.currency || lab.currency;
                    const showNativeNote =
                      hasPrice && normalizeCurrency(sourceCurrency) !== displayCurrency;

                    return (
                      <tr key={rt} className={isAvailable ? 'hover:bg-slate-50/70' : 'opacity-60'}>
                        <td className="py-3.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                          {restorationLabel(rt)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {item?.material || RESTORATION_DEFAULTS[rt].material}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {item?.turnaroundDays || lab.turnaroundDays} {t.common.days}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 max-w-xs truncate">
                          {item?.notes || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-end whitespace-nowrap">
                          {!isAvailable ? (
                            <span className="text-xs text-slate-400">{t.labProfile.unavailable}</span>
                          ) : hasPrice && item ? (
                            <div>
                              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                                {formatPrice(item.price, sourceCurrency)}
                              </span>
                              {showNativeNote && (
                                <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                                  {formatNative(item.price, sourceCurrency)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {t.labProfile.notPricedYet}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-end whitespace-nowrap">
                          <button
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => onOrderLab(lab, rt)}
                            className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                          >
                            {t.labProfile.orderItemBtn}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Work Photo Gallery */}
      {tab === 'gallery' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {t.labProfile.galleryTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {canManage
                  ? t.labProfile.gallerySubtitleOwner
                  : t.labProfile.gallerySubtitleViewer}
              </p>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setPhotoError(null);
                  setShowAddPhoto((v) => !v);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap self-start cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                {t.labProfile.addPhotoTitle}
              </button>
            )}
          </div>

          {canManage && showAddPhoto && (
            <form
              onSubmit={handleAddPhoto}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {t.labProfile.addPhotoTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddPhoto(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={t.common.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setPhotoSource('upload')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    photoSource === 'upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {t.labProfile.photoSourceUpload}
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoSource('url')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    photoSource === 'url' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  {t.labProfile.photoSourceUrl}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5">
                  {photoSource === 'upload' ? (
                    <div className="space-y-2.5">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        id="lab-gallery-upload"
                      />
                      <label
                        htmlFor="lab-gallery-upload"
                        className="flex flex-col items-center justify-center aspect-[4/3] border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl cursor-pointer overflow-hidden bg-slate-50 transition-colors"
                      >
                        {photoDataUrl ? (
                          <img
                            src={photoDataUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4">
                            <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                            <p className="text-xs font-medium text-slate-700">
                              {t.labProfile.choosePhotoBtn}
                            </p>
                          </div>
                        )}
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <input
                        type="url"
                        dir="ltr"
                        value={photoUrlInput}
                        onChange={(e) => setPhotoUrlInput(e.target.value)}
                        placeholder={t.labProfile.imageUrlPlaceholder}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                      />
                      {photoUrlInput && (
                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                          <img
                            src={photoUrlInput}
                            alt="Preview"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="md:col-span-7 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.labProfile.photoTitleLabel}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={photoTitle}
                      onChange={(e) => setPhotoTitle(e.target.value)}
                      placeholder={t.labProfile.photoTitlePlaceholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.labProfile.photoCategoryLabel}
                    </label>
                    <select
                      value={photoCategory}
                      onChange={(e) => setPhotoCategory(e.target.value as RestorationType)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                    >
                      {RESTORATION_TYPES.map((rt) => (
                        <option key={rt} value={rt}>
                          {restorationLabel(rt)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.labProfile.photoCaptionLabel}
                    </label>
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      placeholder={t.labProfile.photoCaptionPlaceholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  {photoError && (
                    <div className="px-3 py-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                      {photoError}
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddPhoto(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                    >
                      {t.common.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={uploadingPhoto}
                      className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {uploadingPhoto ? t.labProfile.uploadingPhotoBtn : t.labProfile.uploadPhotoBtn}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {galleryCategories.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setPhotoCategoryFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  photoCategoryFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {t.labProfile.allCategories}
              </button>
              {galleryCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPhotoCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                    photoCategoryFilter === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {restorationLabel(cat)}
                </button>
              ))}
            </div>
          )}

          {filteredGallery.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <ImagePlus className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                {t.labProfile.emptyGalleryTitle}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {canManage ? t.labProfile.emptyGalleryOwner : t.labProfile.emptyGalleryViewer}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredGallery.map((photo) => (
                <article
                  key={photo.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="aspect-[4/3] bg-slate-100 overflow-hidden block w-full cursor-pointer group"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </button>
                  <div className="p-4 flex items-start justify-between gap-3 flex-1">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-teal-700">
                        {restorationLabel(photo.category)} · {formatRelativeTime(photo.createdAt)}
                      </p>
                      <h3 className="font-display text-sm font-semibold text-slate-900 mt-0.5 truncate">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{photo.caption}</p>
                      )}
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void handleDeletePhoto(photo.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer shrink-0"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: About & Edit Details */}
      {tab === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {t.labProfile.aboutTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{lab.description}</p>
            <dl className="divide-y divide-slate-200 text-sm pt-2">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">{t.common.region}</dt>
                <dd className="font-medium text-slate-900">{lab.regionName}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">{t.common.city}</dt>
                <dd className="font-medium text-slate-900">{lab.city}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">{t.labProfile.licenseLabel}</dt>
                <dd className="font-mono text-xs text-slate-900" dir="ltr">
                  {lab.licenseNumber || '—'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">{t.labProfile.baseCurrencyLabel}</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900" dir="ltr">
                  {labNativeCurrency}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-slate-500">{t.labProfile.turnaroundLabel}</dt>
                <dd className="font-mono text-xs text-slate-900 tabular-nums">
                  {lab.turnaroundDays} {t.common.days}
                </dd>
              </div>
              <div className="py-3 space-y-1.5">
                <dt className="text-slate-500 text-xs">{t.labProfile.specialtiesLabel}</dt>
                <dd className="text-xs text-slate-800 leading-relaxed">
                  {lab.specialties.map((s) => specialtyLabel(s)).join(' · ')}
                </dd>
              </div>
            </dl>
          </section>

          {canManage && (
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.labProfile.editProfileTitle}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.admin.labName}
                  </label>
                  <input
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.common.city}
                  </label>
                  <input
                    required
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.labProfile.licenseLabel}
                  </label>
                  <input
                    value={editLicense}
                    onChange={(e) => setEditLicense(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.labProfile.baseCurrencyLabel}
                  </label>
                  <select
                    dir="ltr"
                    value={editCurrency}
                    onChange={(e) => setEditCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.turnaroundDays}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={editTurnaround}
                    onChange={(e) => setEditTurnaround(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.onboarding.showcasePhoto}
                  </label>
                  <select
                    value={editImageKey}
                    onChange={(e) => setEditImageKey(e.target.value as LabImageKey)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                  >
                    <option value="hero">Digital Milling Studio</option>
                    <option value="crown">Zirconia Craft</option>
                    <option value="qc">Loupe Quality Check</option>
                    <option value="desk">Clinic Intake Desk</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.labProfile.specialtiesLabel}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LAB_SPECIALTIES.map((s) => {
                    const active = editSpecs.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setEditSpecs((prev) =>
                            prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                          )
                        }
                        className={`px-2.5 py-1 text-xs rounded-lg border cursor-pointer transition-colors ${
                          active
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {specialtyLabel(s)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.onboarding.labOverview}
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
                />
              </div>

              {profileFeedback && (
                <div className="px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  {profileFeedback}
                </div>
              )}
              {profileError && (
                <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {profileError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingProfile ? t.labProfile.savingPricesBtn : t.labProfile.saveProfileBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Lightbox modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/10] bg-slate-950 flex items-center justify-center overflow-hidden">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
            <div className="p-4 sm:p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  {restorationLabel(lightboxPhoto.category)} ·{' '}
                  {formatRelativeTime(lightboxPhoto.createdAt)}
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {lightboxPhoto.title}
                </h3>
                {lightboxPhoto.caption && (
                  <p className="text-sm text-slate-600 mt-1">{lightboxPhoto.caption}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
