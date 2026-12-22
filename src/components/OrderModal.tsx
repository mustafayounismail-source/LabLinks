import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import { X } from 'lucide-react';
import { db } from '../lib/firebase';
import { useCurrency } from '../lib/currency';
import { createLabOrder } from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import {
  FDI_LOWER_TEETH,
  FDI_UPPER_TEETH,
  RESTORATION_DEFAULTS,
  RESTORATION_TYPES,
  VITA_SHADES,
  type ArchOption,
  type DentalLab,
  type LabPriceItem,
  type PriorityOption,
  type RestorationType,
  type UserProfile,
} from '../types/models';

interface OrderModalProps {
  profile: UserProfile;
  lab: DentalLab;
  initialRestorationType?: RestorationType;
  onClose: () => void;
  onCreated: (orderId: string) => void;
}

export function OrderModal({
  profile,
  lab,
  initialRestorationType,
  onClose,
  onCreated,
}: OrderModalProps) {
  const { t, restorationLabel } = useI18n();
  const { convert, formatPrice, formatNative, currency: displayCurrency } = useCurrency();

  const [priceItems, setPriceItems] = useState<LabPriceItem[]>([]);
  const startType: RestorationType = initialRestorationType || 'Zirconia Crown';

  const defaultDue = useMemo(() => {
    const d = new Date(Date.now() + Math.max(2, lab.turnaroundDays) * 86400000);
    return d.toISOString().slice(0, 10);
  }, [lab.turnaroundDays]);

  const [patientRef, setPatientRef] = useState(`PT-${Math.floor(1000 + Math.random() * 9000)}`);
  const [restorationType, setRestorationType] = useState<RestorationType>(startType);
  const [material, setMaterial] = useState(RESTORATION_DEFAULTS[startType].material);
  const [shade, setShade] = useState('A2');
  const [arch, setArch] = useState<ArchOption>('Upper');
  const [teeth, setTeeth] = useState<string[]>(['11']);
  const [priority, setPriority] = useState<PriorityOption>('Standard');
  const [dueDate, setDueDate] = useState(defaultDue);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, `labs/${lab.id}/priceList`), limit(30));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPriceItems(snap.docs.map((d) => d.data() as LabPriceItem));
      },
      () => {
        // Fallback smoothly to lab startingPrice multiplier if priceList is empty
      },
    );
    return unsub;
  }, [lab.id]);

  const matchedPriceItem = useMemo(
    () => priceItems.find((item) => item.restorationType === restorationType),
    [priceItems, restorationType],
  );

  useEffect(() => {
    if (matchedPriceItem?.material) {
      setMaterial(matchedPriceItem.material);
    }
  }, [matchedPriceItem?.id, matchedPriceItem?.material]);

  const units = Math.max(1, teeth.length);
  const labBaseCurrency = (matchedPriceItem?.currency || lab.currency || 'USD').toUpperCase();
  const hasExactLabPrice = Boolean(matchedPriceItem && matchedPriceItem.price > 0);
  const unitBasePrice = hasExactLabPrice && matchedPriceItem
    ? matchedPriceItem.price
    : lab.startingPrice * RESTORATION_DEFAULTS[restorationType].priceMultiplier;
  const urgentFeeInLabCurrency = Math.round(convert(45, 'USD', labBaseCurrency));
  const urgentFee = priority === 'Urgent' ? urgentFeeInLabCurrency : 0;
  const estimatedPrice = Math.min(200000000, Math.round(unitBasePrice * units + urgentFee));
  const activeTurnaround = matchedPriceItem?.turnaroundDays || lab.turnaroundDays;

  const toggleTooth = (code: string) => {
    setTeeth((prev) =>
      prev.includes(code)
        ? prev.filter((item) => item !== code)
        : prev.length >= 32
          ? prev
          : [...prev, code],
    );
  };

  const handleRestorationChange = (next: RestorationType) => {
    setRestorationType(next);
    const nextItem = priceItems.find((i) => i.restorationType === next);
    setMaterial(nextItem?.material || RESTORATION_DEFAULTS[next].material);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!patientRef.trim()) {
      setError('Enter an internal patient case reference.');
      return;
    }
    if (teeth.length === 0) {
      setError('Select at least one tooth on the FDI chart.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await createLabOrder({
        profile,
        lab,
        patientRef: patientRef.trim(),
        restorationType,
        material: material.trim() || RESTORATION_DEFAULTS[restorationType].material,
        shade,
        arch,
        teeth,
        units,
        priority,
        dueDate,
        estimatedPrice,
        notes: notes.trim(),
      });
      onCreated(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {t.orderModal.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lab.name} · {lab.regionName} · {t.orderModal.turnaround} {activeTurnaround} {t.common.days}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto clean-scroll flex-1 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.orderModal.caseRef}
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={patientRef}
                onChange={(e) => setPatientRef(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.orderModal.dueDate}
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.orderModal.priority}
              </label>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Standard', 'Urgent'] as PriorityOption[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPriority(opt)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      priority === opt
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt === 'Urgent'
                      ? `${t.labProfile.urgentLabel} (+${formatPrice(45, 'USD')})`
                      : t.common.standard}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.orderModal.restorationType}
              </label>
              <select
                value={restorationType}
                onChange={(e) => handleRestorationChange(e.target.value as RestorationType)}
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
                {t.orderModal.material}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.orderModal.shade}
                </label>
                <select
                  value={shade}
                  onChange={(e) => setShade(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                >
                  {VITA_SHADES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.orderModal.arch}
                </label>
                <select
                  value={arch}
                  onChange={(e) => setArch(e.target.value as ArchOption)}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                >
                  <option value="Upper">{t.common.upper}</option>
                  <option value="Lower">{t.common.lower}</option>
                  <option value="Both">{t.common.both}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4" dir="ltr">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">{t.orderModal.fdiTitle}</p>
                <p className="text-xs text-slate-500">{t.orderModal.fdiSubtitle}</p>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs text-slate-700 tabular-nums">
                  {teeth.length} {t.orderModal.selectedCount} ({teeth.slice().sort().join(', ') || '—'})
                </span>
              </div>
            </div>

            <div className="space-y-2 overflow-x-auto pb-1">
              <div className="flex items-center gap-1 min-w-[540px]">
                <span className="text-[11px] font-medium text-slate-500 w-14 shrink-0">
                  {t.common.upper}
                </span>
                <div className="grid grid-cols-16 gap-1 flex-1">
                  {FDI_UPPER_TEETH.map((code) => {
                    const selected = teeth.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleTooth(code)}
                        className={`h-8 text-[11px] font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-teal-600 text-white border-teal-600 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-1 min-w-[540px]">
                <span className="text-[11px] font-medium text-slate-500 w-14 shrink-0">
                  {t.common.lower}
                </span>
                <div className="grid grid-cols-16 gap-1 flex-1">
                  {FDI_LOWER_TEETH.map((code) => {
                    const selected = teeth.includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleTooth(code)}
                        className={`h-8 text-[11px] font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-teal-600 text-white border-teal-600 font-semibold'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.orderModal.notesLabel}
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.orderModal.notesPlaceholder}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none"
            />
          </div>

          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                {t.orderModal.estimatedTotal} ({units} {units === 1 ? t.common.unit : t.common.units}) ·{' '}
                {hasExactLabPrice ? t.labProfile.exactPriceNote : t.labProfile.estimatedPriceNote}
              </p>
              <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {formatPrice(estimatedPrice, labBaseCurrency)}
              </p>
              {labBaseCurrency !== displayCurrency && (
                <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {t.labProfile.labRateNote} {formatNative(estimatedPrice, labBaseCurrency)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? t.orderModal.submittingBtn : t.orderModal.submitBtn}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
