import { Coins } from 'lucide-react';
import { useCurrency, type CurrencyCode } from '../lib/currency';

interface CurrencySwitcherProps {
  compact?: boolean;
}

export function CurrencySwitcher({ compact = false }: CurrencySwitcherProps) {
  const { currency, setCurrency, currencies } = useCurrency();

  return (
    <label
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      dir="ltr"
    >
      <Coins className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      <select
        aria-label="Currency"
        value={currency}
        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
        className="text-xs font-mono font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer pr-0.5"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {compact ? c.code : `${c.code} (${c.symbol})`}
          </option>
        ))}
      </select>
    </label>
  );
}
