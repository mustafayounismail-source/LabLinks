import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Check, MessageSquare, PackageCheck, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useCurrency } from '../lib/currency';
import { updateOrderClinicNotes, updateOrderStatus } from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import {
  ORDER_FLOW_STEPS,
  ORDER_STATUS_META,
  formatTimestamp,
  type LabOrder,
  type OrderEvent,
  type OrderStatus,
  type PriorityOption,
  type UserProfile,
} from '../types/models';

interface OrderDetailDrawerProps {
  order: LabOrder;
  labCurrency?: string;
  profile: UserProfile;
  onClose: () => void;
  onMessagePartner: (order: LabOrder) => void;
}

export function OrderDetailDrawer({
  order,
  labCurrency = 'USD',
  profile,
  onClose,
  onMessagePartner,
}: OrderDetailDrawerProps) {
  const { t, statusLabel, restorationLabel } = useI18n();
  const { formatPrice } = useCurrency();
  const [events, setEvents] = useState<OrderEvent[]>([]);
  const [nextStatus, setNextStatus] = useState<OrderStatus>(
    ORDER_STATUS_META[order.status].next || order.status,
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [labNotes, setLabNotes] = useState(order.labNotes || '');
  const [trackingCode, setTrackingCode] = useState(order.trackingCode || '');
  const [clinicNotes, setClinicNotes] = useState(order.notes || '');
  const [clinicDueDate, setClinicDueDate] = useState(order.dueDate);
  const [clinicPriority, setClinicPriority] = useState<PriorityOption>(order.priority);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = profile.role === 'admin';
  const isLabOwner = order.labOwnerUid === profile.uid;
  const isClinicOwner = order.clinicUid === profile.uid;
  const isTerminal = order.status === 'delivered' || order.status === 'cancelled';

  useEffect(() => {
    setNextStatus(ORDER_STATUS_META[order.status].next || order.status);
    setLabNotes(order.labNotes || '');
    setTrackingCode(order.trackingCode || '');
    setClinicNotes(order.notes || '');
    setClinicDueDate(order.dueDate);
    setClinicPriority(order.priority);
  }, [order]);

  useEffect(() => {
    const path = `orders/${order.id}/events`;
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEvents(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderEvent, 'id'>),
          })),
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [order.id]);

  const handleLabOrAdminUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await updateOrderStatus({
        orderId: order.id,
        orderNumber: order.orderNumber,
        clinicUid: order.clinicUid,
        labOwnerUid: order.labOwnerUid,
        actor: profile,
        nextStatus,
        message: statusMessage.trim() || `${statusLabel(nextStatus)}`,
        labNotes,
        trackingCode,
      });
      setStatusMessage('');
      setFeedback(t.orderDrawer.savedFeedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleClinicNotesUpdate = async () => {
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await updateOrderClinicNotes({
        orderId: order.id,
        notes: clinicNotes,
        dueDate: clinicDueDate,
        priority: clinicPriority,
      });
      setFeedback(t.orderDrawer.notesUpdatedFeedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save notes.');
    } finally {
      setSaving(false);
    }
  };

  const handleClinicCancel = async () => {
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await updateOrderStatus({
        orderId: order.id,
        orderNumber: order.orderNumber,
        clinicUid: order.clinicUid,
        labOwnerUid: order.labOwnerUid,
        actor: profile,
        nextStatus: 'cancelled',
        message: 'Cancelled by clinic before fabrication.',
      });
      setFeedback(t.orderDrawer.cancelledFeedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel order.');
    } finally {
      setSaving(false);
    }
  };

  const currentIdx = ORDER_FLOW_STEPS.indexOf(order.status);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
      <div className="w-full max-w-xl bg-white h-full border-s border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono text-slate-700 font-medium">{order.orderNumber}</span>
              <span>·</span>
              <span>{order.regionName}</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
              {restorationLabel(order.restorationType)} ({order.units} {order.units === 1 ? t.common.unit : t.common.units})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto clean-scroll p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-xs font-medium text-slate-600">{t.orderDrawer.currentStage}</p>
              <span className={`text-sm font-semibold ${ORDER_STATUS_META[order.status].textClass}`}>
                {statusLabel(order.status)}
              </span>
            </div>
            {order.status === 'cancelled' ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                {t.orderDrawer.cancelledNotice}
              </div>
            ) : (
              <div className="grid grid-cols-6 gap-1.5">
                {ORDER_FLOW_STEPS.map((step, i) => {
                  const done = currentIdx >= i;
                  return (
                    <div key={step} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          done ? 'bg-teal-600' : 'bg-slate-200'
                        }`}
                      />
                      <p
                        className={`text-[10px] leading-tight truncate ${
                          done ? 'text-slate-900 font-medium' : 'text-slate-400'
                        }`}
                      >
                        {statusLabel(step)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-4 border-y border-slate-200 text-sm">
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.clinicLabel}</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{order.clinicName}</dd>
              <dd className="text-xs text-slate-500">{order.dentistName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.labLabel}</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{order.labName}</dd>
              <dd className="text-xs text-slate-500">{order.regionName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.caseShade}</dt>
              <dd className="font-mono text-slate-900 mt-0.5" dir="ltr">
                {order.patientRef} · {order.shade}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.duePriority}</dt>
              <dd className="font-mono text-slate-900 tabular-nums mt-0.5">
                {order.dueDate} ·{' '}
                <span className={order.priority === 'Urgent' ? 'text-amber-700 font-semibold' : ''}>
                  {order.priority === 'Urgent' ? t.common.urgent : t.common.standard}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.materialArch}</dt>
              <dd className="text-slate-900 mt-0.5">
                {order.material} (
                {order.arch === 'Upper'
                  ? t.common.upper
                  : order.arch === 'Lower'
                    ? t.common.lower
                    : t.common.both}
                )
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.orderDrawer.estimatedPrice}</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatPrice(order.estimatedPrice, labCurrency)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">{t.orderDrawer.fdiTeeth}</dt>
              <dd className="font-mono text-slate-900 mt-0.5" dir="ltr">
                {order.teeth.slice().sort().join(', ') || '—'}
              </dd>
            </div>
            {order.trackingCode && (
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">{t.orderDrawer.trackingCode}</dt>
                <dd className="font-mono text-teal-700 font-medium mt-0.5 inline-flex items-center gap-1.5" dir="ltr">
                  <PackageCheck className="w-4 h-4" />
                  {order.trackingCode}
                </dd>
              </div>
            )}
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">{t.orderDrawer.clinicNotes}</dt>
              <dd className="text-slate-700 mt-0.5">{order.notes || t.orderDrawer.noNotes}</dd>
            </div>
            {order.labNotes && (
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">{t.orderDrawer.labNotes}</dt>
                <dd className="text-slate-700 mt-0.5">{order.labNotes}</dd>
              </div>
            )}
          </dl>

          <button
            type="button"
            onClick={() => onMessagePartner(order)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            {t.orderDrawer.messageAboutOrder}
          </button>

          {feedback && (
            <div className="px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              {feedback}
            </div>
          )}
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          {(isAdmin || (isLabOwner && !isTerminal)) && (
            <form
              onSubmit={handleLabOrAdminUpdate}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {isAdmin ? t.orderDrawer.adminUpdateHeading : t.orderDrawer.labUpdateHeading}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.orderDrawer.stageLabel}
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                  >
                    {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {statusLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.orderDrawer.trackingCode}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    dir="ltr"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder={t.orderDrawer.courierPlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.orderDrawer.labNotesLabel}
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={labNotes}
                  onChange={(e) => setLabNotes(e.target.value)}
                  placeholder={t.orderDrawer.labNotesPlaceholder}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.orderDrawer.timelineMsgLabel}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={statusMessage}
                  onChange={(e) => setStatusMessage(e.target.value)}
                  placeholder={t.orderDrawer.timelineMsgPlaceholder}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-teal-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2 px-4 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {saving ? t.orderDrawer.savingUpdate : t.orderDrawer.saveUpdateNotify}
              </button>
            </form>
          )}

          {isClinicOwner && !isAdmin && (order.status === 'submitted' || order.status === 'accepted') && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {t.orderDrawer.modifyBeforeFab}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.orderModal.dueDate}
                  </label>
                  <input
                    type="date"
                    value={clinicDueDate}
                    onChange={(e) => setClinicDueDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.orderModal.priority}
                  </label>
                  <select
                    value={clinicPriority}
                    onChange={(e) => setClinicPriority(e.target.value as PriorityOption)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Standard">{t.common.standard}</option>
                    <option value="Urgent">{t.common.urgent}</option>
                  </select>
                </div>
              </div>
              <textarea
                rows={2}
                value={clinicNotes}
                onChange={(e) => setClinicNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleClinicCancel}
                  className="px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                >
                  {t.orderDrawer.cancelOrder}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleClinicNotesUpdate}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {t.orderDrawer.saveNotes}
                </button>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              {t.orderDrawer.timelineTitle}
            </h3>
            {events.length === 0 ? (
              <p className="text-xs text-slate-500">{t.orderDrawer.noEvents}</p>
            ) : (
              <ol className="space-y-4 border-s border-slate-200 ms-2 ps-4">
                {events.map((ev, idx) => (
                  <li key={ev.id || idx} className="relative">
                    <span
                      className={`absolute -start-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-teal-600' : 'bg-slate-300'
                      }`}
                    />
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className={`font-semibold ${ORDER_STATUS_META[ev.status].textClass}`}>
                        {statusLabel(ev.status)}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{formatTimestamp(ev.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-800 mt-0.5">{ev.message}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.actorName} ({ev.actorRole})
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
