import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import { CheckCircle2, Eye, EyeOff, Flag, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  adminModerateMarketReport,
  deleteMarketListing,
  setMarketListingStatus,
} from '../lib/firestoreActions';
import { useMarketI18n } from '../lib/marketI18n';
import {
  formatRelativeTime,
  type MarketListing,
  type MarketReport,
} from '../types/models';

interface AdminMarketModerationProps {
  onNotice: (message: string) => void;
}

function toMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

export function AdminMarketModeration({ onNotice }: AdminMarketModerationProps) {
  const { mt, reportReasonLabel, reportStatusLabel, listingStatusLabel, sectionLabel } =
    useMarketI18n();
  const [reports, setReports] = useState<MarketReport[]>([]);
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [notesByReport, setNotesByReport] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsubReports = onSnapshot(
      query(collection(db, 'marketReports'), limit(100)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as MarketReport)
          .sort((a, b) => {
            if (a.status === 'open' && b.status !== 'open') return -1;
            if (b.status === 'open' && a.status !== 'open') return 1;
            return toMillis(b.createdAt) - toMillis(a.createdAt);
          });
        setReports(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'marketReports');
      },
    );

    const unsubListings = onSnapshot(
      query(collection(db, 'marketListings'), limit(120)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as MarketListing)
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setListings(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'marketListings_admin');
      },
    );

    return () => {
      unsubReports();
      unsubListings();
    };
  }, []);

  const handleModerateReport = async (
    report: MarketReport,
    status: 'reviewed' | 'dismissed' | 'removed',
    hideListing: boolean,
  ) => {
    await adminModerateMarketReport({
      reportId: report.id,
      status,
      adminNote: (notesByReport[report.id] || '').trim(),
      hideListingId: hideListing ? report.listingId : undefined,
    });
    onNotice(mt.adminModeratedMsg);
  };

  const handleToggleListingHidden = async (item: MarketListing) => {
    const nextStatus = item.status === 'hidden' ? 'active' : 'hidden';
    await setMarketListingStatus({
      listingId: item.id,
      status: nextStatus,
      moderationNote: nextStatus === 'hidden' ? 'Hidden by administrator moderation.' : '',
    });
    onNotice(mt.adminModeratedMsg);
  };

  const handleDeleteListing = async (id: string) => {
    await deleteMarketListing(id);
    onNotice(mt.deletedMsg);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
            <Flag className="w-4 h-4 text-rose-600" />
            {mt.adminReportsHeading} ({reports.filter((r) => r.status === 'open').length} open)
          </h2>
        </div>

        {reports.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{mt.adminNoReports}</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {reports.map((report) => (
              <div key={report.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          report.status === 'open'
                            ? 'text-rose-700'
                            : report.status === 'removed'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {reportStatusLabel(report.status)}
                      </span>
                      <span>·</span>
                      <span className="text-slate-600">{reportReasonLabel(report.reason)}</span>
                      <span>·</span>
                      <span className="font-mono text-slate-400">
                        {formatRelativeTime(report.createdAt)}
                      </span>
                    </div>
                    <p className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                      {report.listingTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      {mt.adminReportedBy}: {report.reporterName}
                    </p>
                    {report.details && (
                      <p className="text-xs text-slate-700 mt-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        {report.details}
                      </p>
                    )}
                    {report.adminNote && (
                      <p className="text-xs text-teal-800 mt-1">{report.adminNote}</p>
                    )}
                  </div>
                </div>

                {report.status === 'open' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={400}
                      value={notesByReport[report.id] || ''}
                      onChange={(e) =>
                        setNotesByReport((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      placeholder={mt.adminModNotePlaceholder}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => void handleModerateReport(report, 'dismissed', false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        {mt.adminDismissReport}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerateReport(report, 'reviewed', false)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {mt.adminMarkReviewed}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModerateReport(report, 'removed', true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        {mt.adminRemoveListing}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            {mt.adminListingsHeading} ({listings.length})
          </h2>
        </div>

        {listings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{mt.adminNoListings}</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {listings.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{sectionLabel(item.section)}</span>
                    <span>·</span>
                    <span>{item.location}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      {item.price.toLocaleString('en-US')} {item.currency}
                    </span>
                    <span>·</span>
                    <span
                      className={`font-semibold ${
                        item.status === 'hidden'
                          ? 'text-rose-700'
                          : item.status === 'sold'
                            ? 'text-slate-600'
                            : 'text-emerald-700'
                      }`}
                    >
                      {listingStatusLabel(item.status)}
                    </span>
                  </div>
                  <p className="font-display text-sm font-semibold text-slate-900 mt-0.5 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500">{item.ownerName}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleListingHidden(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {item.status === 'hidden' ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    {item.status === 'hidden' ? mt.adminRestoreListing : mt.adminHideListing}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteListing(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                    aria-label={mt.deleteBtn}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
