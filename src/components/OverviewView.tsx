import { ArrowRight, Bell, ClipboardList, MessageSquare, Plus } from 'lucide-react';
import { useCurrency } from '../lib/currency';
import { useI18n } from '../lib/i18n';
import {
  ORDER_STATUS_META,
  formatRelativeTime,
  type AppNotification,
  type AppTab,
  type DentalLab,
  type LabOrder,
  type Region,
  type UserProfile,
} from '../types/models';

interface OverviewViewProps {
  profile: UserProfile;
  regions: Region[];
  labs: DentalLab[];
  orders: LabOrder[];
  notifications: AppNotification[];
  unreadMessages: number;
  onNavigate: (tab: AppTab) => void;
  onSelectOrder: (order: LabOrder) => void;
  onViewLab: (lab: DentalLab) => void;
  onOrderLab: (lab: DentalLab) => void;
  onOpenNotification?: (n: AppNotification) => void;
}

export function OverviewView({
  profile,
  regions,
  labs,
  orders,
  notifications,
  unreadMessages,
  onNavigate,
  onSelectOrder,
  onViewLab,
  onOrderLab,
  onOpenNotification,
}: OverviewViewProps) {
  const { t, statusLabel, restorationLabel, specialtyLabel } = useI18n();
  const { currency, convert, formatPrice } = useCurrency();
  const activeOrders = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled',
  );
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const activeLabs = labs.filter((l) => l.isActive);
  const regionalLabs = profile.regionId
    ? activeLabs.filter((l) => l.regionId === profile.regionId)
    : activeLabs;
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const labCurrencyMap = new Map<string, string>();
  labs.forEach((l) => labCurrencyMap.set(l.id, l.currency || 'USD'));
  const totalValue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce(
      (acc, o) => acc + convert(o.estimatedPrice || 0, labCurrencyMap.get(o.labId) || 'USD', currency),
      0,
    );

  const newOrders = orders.filter((o) => o.status === 'submitted');

  if (profile.role === 'lab') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              {`${t.overview.labKicker} · ${profile.organizationName || profile.regionName}`}
            </p>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              {t.overview.welcome}, {profile.displayName}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer self-start"
          >
            <ClipboardList className="w-4 h-4" />
            {t.overview.viewIncoming}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`text-start p-5 rounded-xl border transition-colors cursor-pointer ${
              newOrders.length > 0
                ? 'bg-teal-50/70 border-teal-200 hover:border-teal-300'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {t.overview.labNewOrdersTitle}
              </span>
              <ClipboardList
                className={`w-4 h-4 ${newOrders.length > 0 ? 'text-teal-700' : 'text-slate-400'}`}
              />
            </div>
            <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
              {newOrders.length}
            </p>
            <p
              className={`text-xs mt-1 ${
                newOrders.length > 0 ? 'text-teal-800 font-medium' : 'text-slate-500'
              }`}
            >
              {newOrders.length > 0 ? t.overview.labNewOrdersSome : t.overview.labNewOrdersNone}
              {activeOrders.length > newOrders.length &&
                ` · ${activeOrders.length} ${t.overview.labActiveSuffix}`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className={`text-start p-5 rounded-xl border transition-colors cursor-pointer ${
              unreadMessages > 0
                ? 'bg-teal-50/70 border-teal-200 hover:border-teal-300'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {t.overview.labNewMessagesTitle}
              </span>
              <MessageSquare
                className={`w-4 h-4 ${unreadMessages > 0 ? 'text-teal-700' : 'text-slate-400'}`}
              />
            </div>
            <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
              {unreadMessages}
            </p>
            <p
              className={`text-xs mt-1 ${
                unreadMessages > 0 ? 'text-teal-800 font-medium' : 'text-slate-500'
              }`}
            >
              {unreadMessages > 0 ? t.overview.labNewMessagesSome : t.overview.labNewMessagesNone}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className={`text-start p-5 rounded-xl border transition-colors cursor-pointer ${
              unreadNotifs > 0
                ? 'bg-teal-50/70 border-teal-200 hover:border-teal-300'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {t.overview.labAlertsTitle}
              </span>
              <Bell
                className={`w-4 h-4 ${unreadNotifs > 0 ? 'text-teal-700' : 'text-slate-400'}`}
              />
            </div>
            <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
              {unreadNotifs}
            </p>
            <p
              className={`text-xs mt-1 ${
                unreadNotifs > 0 ? 'text-teal-800 font-medium' : 'text-slate-500'
              }`}
            >
              {unreadNotifs > 0 ? t.overview.labAlertsSome : t.overview.labAlertsNone}
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.overview.incomingOrdersHeading}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
              >
                {t.overview.viewAll}
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t.overview.noOrdersLabHint}
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {orders.slice(0, 6).map((o) => {
                  const isNew = o.status === 'submitted';
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onSelectOrder(o)}
                      className={`w-full text-start px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                        isNew ? 'bg-teal-50/40' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {o.orderNumber}
                          </span>
                          {isNew && (
                            <span className="text-[11px] font-semibold text-teal-700">
                              {t.overview.labNewBadge}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                          {o.clinicName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {restorationLabel(o.restorationType)} · {o.units}{' '}
                          {o.units === 1 ? t.common.unit : t.common.units}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <span
                          className={`text-xs font-semibold block ${ORDER_STATUS_META[o.status].textClass}`}
                        >
                          {statusLabel(o.status)}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5 block">
                          {t.overview.duePrefix} {o.dueDate}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.overview.liveNotifications}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
              >
                {t.overview.seeAll}
              </button>
            </div>
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t.overview.noNotifications}
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {notifications.slice(0, 6).map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenNotification ? onOpenNotification(n) : onNavigate('notifications')
                      }
                      className={`w-full text-start p-4 cursor-pointer transition-colors hover:bg-slate-50 ${
                        n.isRead ? '' : 'bg-teal-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className={n.isRead ? '' : 'text-teal-700 font-semibold'}>
                          {n.isRead ? t.common.read : t.common.new}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 mt-0.5 truncate">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            {profile.role === 'admin'
              ? t.overview.adminKicker
              : `${t.overview.clinicKicker} · ${profile.regionName}`}
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
            {t.overview.welcome}, {profile.displayName}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 self-start">
          {profile.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.overview.openAdmin}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('labs')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.overview.orderFromLab}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x rtl:lg:divide-x-reverse divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">{t.overview.kpiActiveOrders}</p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {activeOrders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {completedOrders.length} {t.overview.kpiDelivered}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            {profile.role === 'clinic' ? t.overview.kpiLabsInRegion : t.overview.kpiRegisteredLabs}
          </p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {profile.role === 'clinic' ? regionalLabs.length : activeLabs.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {regions.filter((r) => r.isActive).length} {t.overview.kpiActiveRegions}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">{t.overview.kpiUnreadUpdates}</p>
          <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1.5">
            {unreadNotifs + unreadMessages}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {unreadNotifs} {t.overview.kpiAlertsWord} · {unreadMessages} {t.overview.kpiMessagesWord}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">{t.overview.kpiOrderVolume}</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1.5 truncate">
            {formatPrice(totalValue, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{t.overview.kpiExcludesCancelled}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {t.overview.recentOrders}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
            >
              {t.overview.viewAll}
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
          {orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {t.overview.noOrders}{' '}
              {profile.role === 'admin' && labs.length === 0
                ? t.overview.noOrdersAdminHint
                : t.overview.noOrdersClinicHint}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <tbody className="divide-y divide-slate-200 text-sm">
                  {orders.slice(0, 6).map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => onSelectOrder(o)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-5 whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {o.orderNumber}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-slate-900 truncate max-w-[180px]">
                          {o.labName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {restorationLabel(o.restorationType)} · {o.units} {o.units === 1 ? t.common.unit : t.common.units}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${ORDER_STATUS_META[o.status].textClass}`}>
                          {statusLabel(o.status)}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-end whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                        {t.overview.duePrefix} {o.dueDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {t.overview.liveNotifications}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer whitespace-nowrap"
            >
              {t.overview.seeAll}
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {t.overview.noNotifications}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {notifications.slice(0, 5).map((n) => (
                <li
                  key={n.id}
                  onClick={() => onNavigate('notifications')}
                  className={`p-4 cursor-pointer transition-colors hover:bg-slate-50 ${
                    n.isRead ? '' : 'bg-teal-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className={n.isRead ? '' : 'text-teal-700 font-semibold'}>
                      {n.isRead ? t.common.read : t.common.new}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-0.5 truncate">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {activeLabs.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {profile.role === 'clinic' && regionalLabs.length > 0
                ? `${t.overview.labsServing} ${profile.regionName}`
                : t.overview.featuredLabs}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('labs')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              {t.overview.fullDirectory}
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(regionalLabs.length > 0 ? regionalLabs : activeLabs).slice(0, 3).map((lab) => (
              <div
                key={lab.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    {lab.regionName} · {lab.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => onViewLab(lab)}
                    className="font-display text-sm font-semibold text-slate-900 hover:text-teal-700 transition-colors mt-1 text-start cursor-pointer"
                  >
                    {lab.name}
                  </button>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                    {lab.specialties.map((s) => specialtyLabel(s)).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {lab.turnaroundDays}d · {t.common.from.toLowerCase()}{' '}
                    {formatPrice(lab.startingPrice, lab.currency)}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onViewLab(lab)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      {t.labProfile.tabPrices}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOrderLab(lab)}
                      className="text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                    >
                      {t.overview.orderBtn}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
