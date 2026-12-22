import { useMemo, useState } from 'react';
import { ClipboardList, Plus, Search } from 'lucide-react';
import { useCurrency } from '../lib/currency';
import { useI18n } from '../lib/i18n';
import {
  ORDER_STATUS_META,
  type DentalLab,
  type LabOrder,
  type OrderStatus,
  type UserProfile,
} from '../types/models';

interface OrdersViewProps {
  profile: UserProfile;
  orders: LabOrder[];
  labs: DentalLab[];
  onSelectOrder: (order: LabOrder) => void;
  onBrowseLabs: () => void;
}

const STATUS_KEYS: ('all' | OrderStatus)[] = [
  'all',
  'submitted',
  'accepted',
  'in_fabrication',
  'quality_check',
  'dispatched',
  'delivered',
];

export function OrdersView({
  profile,
  orders,
  labs,
  onSelectOrder,
  onBrowseLabs,
}: OrdersViewProps) {
  const { t, statusLabel, restorationLabel } = useI18n();
  const { formatPrice } = useCurrency();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const labCurrencyMap = useMemo(() => {
    const map = new Map<string, string>();
    labs.forEach((l) => map.set(l.id, l.currency || 'USD'));
    return map;
  }, [labs]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.labName} ${o.clinicName} ${o.patientRef} ${o.restorationType} ${o.regionName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {t.orders.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.orders.subtitle}</p>
        </div>
        {profile.role !== 'lab' && (
          <button
            type="button"
            onClick={onBrowseLabs}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            {t.orders.newOrder}
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto clean-scroll">
          {STATUS_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'all' ? t.common.all : statusLabel(key)}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.orders.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.orders.noOrdersTitle}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            {orders.length === 0 ? t.orders.noOrdersEmpty : t.orders.noOrdersFiltered}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">{t.orders.colOrder}</th>
                  <th className="py-3 px-4">{t.orders.colClinicLab}</th>
                  <th className="py-3 px-4">{t.orders.colRestoration}</th>
                  <th className="py-3 px-4">{t.orders.colStatus}</th>
                  <th className="py-3 px-4">{t.orders.colDueDate}</th>
                  <th className="py-3 px-4 text-end">{t.orders.colEstimate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => onSelectOrder(o)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {o.orderNumber}
                      </p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5">{o.patientRef}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {profile.role === 'lab' ? o.clinicName : o.labName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {o.regionName}
                        {profile.role === 'admin' ? ` · ${o.clinicName}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-900">{restorationLabel(o.restorationType)}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {o.units} {o.units === 1 ? t.common.unit : t.common.units} · {o.shade}
                        {o.priority === 'Urgent' ? ` · ${t.common.urgent}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`text-xs font-semibold ${ORDER_STATUS_META[o.status].textClass}`}>
                        {statusLabel(o.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slate-700 tabular-nums">
                      {o.dueDate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-end font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatPrice(o.estimatedPrice, labCurrencyMap.get(o.labId) || 'USD')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
