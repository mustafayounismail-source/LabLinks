import { useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/firestoreActions';
import { useI18n } from '../lib/i18n';
import { formatRelativeTime, type AppNotification } from '../types/models';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onOpenNotification: (n: AppNotification) => void;
}

export function NotificationsView({
  notifications,
  onOpenNotification,
}: NotificationsViewProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [busy, setBusy] = useState(false);

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await markAllNotificationsRead(notifications);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {t.notifications.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.notifications.subtitle}</p>
        </div>
        <div className="flex items-center gap-3 self-start">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.common.all} ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'unread' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.common.unread} ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              {t.notifications.markAllRead}
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Bell className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.notifications.emptyTitle}
          </h3>
          <p className="text-sm text-slate-500 mt-1">{t.notifications.emptyBody}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:px-5 flex items-start justify-between gap-4 transition-colors ${
                n.isRead ? 'bg-white' : 'bg-teal-50/40'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenNotification(n)}
                className="flex-1 min-w-0 text-start cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className={n.isRead ? 'text-slate-500' : 'text-teal-700 font-semibold'}>
                    {n.isRead ? t.common.read : t.common.new}
                  </span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{n.title}</p>
                <p className="text-sm text-slate-600 mt-0.5">{n.body}</p>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id, true)}
                    className="px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.notifications.markRead}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void deleteNotification(n.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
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
  );
}
