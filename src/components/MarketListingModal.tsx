import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import { useCurrency } from '../lib/currency';
import {
  createMarketListing,
  updateMarketListing,
  type MarketListingInput,
} from '../lib/firestoreActions';
import { compressListingPhoto } from '../lib/imageCompress';
import { useMarketI18n } from '../lib/marketI18n';
import {
  findProhibitedMarketTerm,
  MARKET_CLINIC_CATEGORIES,
  MARKET_CONDITIONS,
  MARKET_LAB_CATEGORIES,
  type MarketCondition,
  type MarketListing,
  type MarketSection,
  type UserProfile,
} from '../types/models';

interface MarketListingModalProps {
  profile: UserProfile;
  defaultSection: MarketSection;
  editingListing?: MarketListing | null;
  onClose: () => void;
  onSaved: (message: string, section: MarketSection) => void;
}

export function MarketListingModal({
  profile,
  defaultSection,
  editingListing,
  onClose,
  onSaved,
}: MarketListingModalProps) {
  const { mt, conditionLabel, categoryLabel } = useMarketI18n();
  const { currency: activeCurrency, currencies } = useCurrency();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialSection: MarketSection = editingListing?.section || defaultSection;
  const categoriesForSection = (sec: MarketSection) =>
    sec === 'lab_equipment' ? MARKET_LAB_CATEGORIES : MARKET_CLINIC_CATEGORIES;

  const [section, setSection] = useState<MarketSection>(initialSection);
  const [title, setTitle] = useState(editingListing?.title || '');
  const [category, setCategory] = useState(
    editingListing?.category || categoriesForSection(initialSection)[0],
  );
  const [brand, setBrand] = useState(editingListing?.brand || '');
  const [condition, setCondition] = useState<MarketCondition>(
    editingListing?.condition || 'good',
  );
  const [price, setPrice] = useState<string>(
    editingListing ? String(editingListing.price) : '',
  );
  const [currency, setCurrency] = useState<string>(
    editingListing?.currency || activeCurrency || 'USD',
  );
  const [location, setLocation] = useState(
    editingListing?.location || profile.regionName || '',
  );
  const [description, setDescription] = useState(editingListing?.description || '');
  const [phone, setPhone] = useState(editingListing?.phone || profile.phone || '');
  const [whatsapp, setWhatsapp] = useState(
    editingListing?.whatsapp || profile.whatsapp || '',
  );
  const [sameAsPhone, setSameAsPhone] = useState(() => {
    const p = editingListing?.phone || profile.phone || '';
    const w = editingListing?.whatsapp || profile.whatsapp || '';
    return Boolean(p && w && p === w);
  });
  const [photos, setPhotos] = useState<string[]>(editingListing?.photos || []);
  const [policyAccepted, setPolicyAccepted] = useState(Boolean(editingListing?.policyAccepted));
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentCategories = categoriesForSection(section);

  const handleSectionChange = (next: MarketSection) => {
    setSection(next);
    const list = categoriesForSection(next);
    if (!(list as readonly string[]).includes(category)) {
      setCategory(list[0]);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);

    const remaining = 4 - photos.length;
    if (remaining <= 0) {
      setError(mt.maxPhotosError);
      e.target.value = '';
      return;
    }

    const toProcess = files.slice(0, remaining);
    if (files.length > remaining) {
      setError(mt.maxPhotosError);
    }

    setCompressing(true);
    try {
      const nextUrls: string[] = [];
      for (const file of toProcess) {
        const compressed = await compressListingPhoto(file);
        nextUrls.push(compressed);
      }
      setPhotos((prev) => [...prev, ...nextUrls].slice(0, 4));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(`${mt.photoErrorPrefix} ${msg}`);
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const removePhotoAt = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedLoc = location.trim();
    const trimmedPhone = phone.trim();
    const trimmedWhatsapp = (sameAsPhone ? trimmedPhone : whatsapp).trim();

    if (
      trimmedTitle.length < 3 ||
      !category.trim() ||
      trimmedLoc.length < 2 ||
      (!trimmedPhone && !trimmedWhatsapp)
    ) {
      setError(mt.requiredFieldsError);
      return;
    }

    const restricted = findProhibitedMarketTerm(
      `${trimmedTitle} ${brand} ${description}`,
    );
    if (restricted) {
      setError(`${mt.prohibitedKeywordError} "${restricted}"`);
      return;
    }

    if (!editingListing && !policyAccepted) {
      setError(mt.policyRequiredError);
      return;
    }

    const numericPrice = Math.max(0, Math.min(500000000, Number(price) || 0));
    const input: MarketListingInput = {
      section,
      title: trimmedTitle,
      category: category.trim(),
      brand: brand.trim(),
      condition,
      price: numericPrice,
      currency: currency.toUpperCase().slice(0, 3),
      location: trimmedLoc,
      description: description.trim(),
      phone: trimmedPhone,
      whatsapp: trimmedWhatsapp,
      photos: photos.slice(0, 4),
    };

    setSaving(true);
    try {
      if (editingListing) {
        await updateMarketListing({
          listingId: editingListing.id,
          input,
        });
        onSaved(mt.updatedMsg, section);
      } else {
        await createMarketListing({
          profile,
          input,
          policyAccepted: true,
        });
        onSaved(mt.publishedMsg, section);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : mt.requiredFieldsError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto clean-scroll shadow-xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="sticky top-0 z-10 bg-white px-5 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingListing ? mt.editTitle : mt.newTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{mt.formSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg leading-relaxed">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              {mt.fieldSection}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSectionChange('clinic_equipment')}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-lg border text-start transition-colors cursor-pointer ${
                  section === 'clinic_equipment'
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {mt.sectionClinic}
              </button>
              <button
                type="button"
                onClick={() => handleSectionChange('lab_equipment')}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-lg border text-start transition-colors cursor-pointer ${
                  section === 'lab_equipment'
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {mt.sectionLab}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldTitle} *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={mt.fieldTitlePlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldCategory} *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
              >
                {currentCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldBrand}
              </label>
              <input
                type="text"
                maxLength={80}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={mt.fieldBrandPlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldCondition} *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as MarketCondition)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
              >
                {MARKET_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {conditionLabel(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldLocation} *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={mt.fieldLocationPlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldPrice} *
              </label>
              <input
                type="number"
                required
                min={0}
                max={500000000}
                step="any"
                dir="ltr"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldCurrency} *
              </label>
              <select
                dir="ltr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {mt.fieldDescription}
            </label>
            <textarea
              rows={3}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={mt.fieldDescriptionPlaceholder}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {mt.fieldPhone}
              </label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+964 770 000 0000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  {mt.fieldWhatsapp}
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
                  {mt.sameAsPhone}
                </label>
              </div>
              <input
                type="tel"
                dir="ltr"
                disabled={sameAsPhone}
                maxLength={40}
                value={sameAsPhone ? phone : whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+964 770 000 0000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1 border-t border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-700">
                  {mt.fieldPhotos} ({photos.length}/4)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">{mt.photosHint}</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
              <button
                type="button"
                disabled={compressing || photos.length >= 4}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {compressing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" />
                )}
                {compressing ? mt.compressingPhotos : mt.addPhotosBtn}
              </button>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {photos.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(-16)}`}
                    className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={src}
                      alt={`${title || 'Item'} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhotoAt(idx)}
                      className="absolute top-1.5 end-1.5 p-1 bg-slate-900/75 hover:bg-rose-600 text-white rounded-md cursor-pointer"
                      aria-label={mt.removePhoto}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-2.5">
            <p className="text-xs text-amber-900 leading-relaxed flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{mt.policyBanner}</span>
            </p>
            {!editingListing && (
              <label className="flex items-start gap-2 text-xs text-amber-950 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => setPolicyAccepted(e.target.checked)}
                  className="mt-0.5 accent-teal-600 rounded"
                />
                <span>{mt.policyCheckLabel}</span>
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || compressing}
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {editingListing
                ? saving
                  ? mt.savingChangesBtn
                  : mt.saveChangesBtn
                : saving
                  ? mt.publishingBtn
                  : mt.publishBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
