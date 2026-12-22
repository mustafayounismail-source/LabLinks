import React, { useState } from 'react';
import {
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useCurrency } from '../lib/currency';
import {
  createMarketReport,
  deleteMarketListing,
  setMarketListingStatus,
} from '../lib/firestoreActions';
import { useMarketI18n } from '../lib/marketI18n';
import {
  formatRelativeTime,
  MARKET_REPORT_REASONS,
  sanitizeTelHref,
  sanitizeWhatsAppHref,
  type MarketListing,
  type MarketReportReason,
  type UserProfile,
} from '../types/models';

interface MarketDetailModalProps {
  listing: MarketListing;
  profile: UserProfile;
  isAdmin: boolean;
  isFavorite: boolean;
  onToggleFavorite: (listingId: string) => void;
  onEdit: (listing: MarketListing) => void;
  onClose: () => void;
  onNotice: (message: string) => void;
}

export function MarketDetailModal({
  listing,
  profile,
  isAdmin,
  isFavorite,
  onToggleFavorite,
  onEdit,
  onClose,
  onNotice,
}: MarketDetailModalProps) {
  const { mt, conditionLabel, categoryLabel, sectionLabel, reportReasonLabel } = useMarketI18n();
  const { formatPrice, currency: activeCurrency } = useCurrency();

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<MarketReportReason>('prohibited_item');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const isOwner = listing.ownerUid === profile.uid;
  const canManage = isOwner || isAdmin;
  const telHref = sanitizeTelHref(listing.phone);
  const waHref = sanitizeWhatsAppHref(
    listing.whatsapp || listing.phone,
    `${mt.whatsappGreeting} ${listing.title}`,
  );
  const hasPhotos = listing.photos && listing.photos.length > 0;
  const activePhoto = hasPhotos ? listing.photos[Math.min(activePhotoIdx, listing.photos.length - 1)] : null;

  const handleToggleSold = async () => {
    setBusy(true);
    try {
      const nextStatus = listing.status === 'sold' ? 'active' : 'sold';
      await setMarketListingStatus({
        listingId: listing.id,
        status: nextStatus,
      });
      onNotice(nextStatus === 'sold' ? mt.markedSoldMsg : mt.markedActiveMsg);
    } finally {
      setBusy(false);
    }
  };

  const handleAdminToggleHidden = async () => {
    setBusy(true);
    try {
      const nextStatus = listing.status === 'hidden' ? 'active' : 'hidden';
      await setMarketListingStatus({
        listingId: listing.id,
        status: nextStatus,
        moderationNote: nextStatus === 'hidden' ? 'Hidden by administrator moderation.' : '',
      });
      onNotice(mt.adminModeratedMsg);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteMarketListing(listing.id);
      onNotice(mt.deletedMsg);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReporting(true);
    try {
      await createMarketReport({
        reporter: profile,
        listingId: listing.id,
        listingTitle: listing.title,
        listingOwnerUid: listing.ownerUid,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setReportOpen(false);
      setReportDetails('');
      onNotice(mt.reportSentMsg);
    } finally {
      setReporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-3 sm:p-4">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto clean-scroll shadow-xl"
        role="dialog"
        aria-modal="true"
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-teal-700 truncate">
            {sectionLabel(listing.section)} · {categoryLabel(listing.category)}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(listing.id)}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-rose-600'
              }`}
              aria-label={mt.favorites}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {listing.status === 'hidden' && (
            <div className="px-4 py-3 text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-semibold">{mt.adminHiddenNotice}</p>
                {listing.moderationNote && <p className="mt-0.5">{listing.moderationNote}</p>}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-6 space-y-2.5">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                {activePhoto ? (
                  <img
                    src={activePhoto}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="w-12 h-12 text-slate-300" />
                )}
                {listing.status === 'sold' && (
                  <span className="absolute top-3 start-3 px-2.5 py-1 text-xs font-semibold text-white bg-slate-900/90 rounded-md">
                    {mt.soldBadge}
                  </span>
                )}
              </div>

              {listing.photos.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {listing.photos.map((p, idx) => (
                    <button
                      key={`${idx}-${p.slice(-10)}`}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                        idx === activePhotoIdx
                          ? 'border-teal-600'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img src={p} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-6 space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 leading-snug">
                  {listing.title}
                </h2>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-2">
                  <p className="font-mono text-2xl font-bold text-teal-700 tabular-nums" dir="ltr">
                    {listing.price.toLocaleString('en-US')} {listing.currency}
                  </p>
                  {activeCurrency !== listing.currency && (
                    <p className="font-mono text-xs text-slate-500 tabular-nums" dir="ltr">
                      ≈ {formatPrice(listing.price, listing.currency)}
                    </p>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-3 border-y border-slate-200 text-xs">
                <div>
                  <dt className="text-slate-500">{mt.conditionLabel}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {conditionLabel(listing.condition)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{mt.brandLabel}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {listing.brand || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{mt.locationLabel}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {listing.location}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{mt.postedBy}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {listing.ownerName}
                    <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                      {formatRelativeTime(listing.createdAt)}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700">{mt.contactSeller}</p>
                {telHref || waHref ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {telHref ? (
                      <a
                        href={telHref}
                        className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Phone className="w-4 h-4 shrink-0" />
                        {mt.callBtn}
                      </a>
                    ) : (
                      <div />
                    )}
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        {mt.whatsappBtn}
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">{mt.noContactNotice}</p>
                )}
                {(listing.phone || listing.whatsapp) && (
                  <p className="text-xs font-mono text-slate-500 tabular-nums" dir="ltr">
                    {listing.phone}
                    {listing.whatsapp && listing.whatsapp !== listing.phone
                      ? ` · WA: ${listing.whatsapp}`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          </div>

          {listing.description && (
            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-700">{mt.descriptionLabel}</h3>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {listing.description}
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            {canManage ? (
              <div className="flex flex-wrap items-center gap-2">
                {listing.status !== 'hidden' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleToggleSold}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {listing.status === 'sold' ? mt.markAvailableBtn : mt.markSoldBtn}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEdit(listing)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {mt.editBtn}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleAdminToggleHidden}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {listing.status === 'hidden' ? mt.adminRestoreListing : mt.adminHideListing}
                  </button>
                )}
                {confirmingDelete ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {mt.confirmDelete}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {mt.deleteBtn}
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            {!isOwner && (
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {mt.reportBtn}
              </button>
            )}
          </div>

          {reportOpen && !isOwner && (
            <form
              onSubmit={handleSubmitReport}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <div>
                <h4 className="text-sm font-semibold text-slate-900">{mt.reportTitle}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{mt.reportSubtitle}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {mt.reportReasonLabel}
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as MarketReportReason)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {MARKET_REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {reportReasonLabel(r)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {mt.reportDetailsLabel}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={mt.reportDetailsPlaceholder}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {mt.submitReportBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
