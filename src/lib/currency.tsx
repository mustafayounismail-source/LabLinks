import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type CurrencyCode =
  | 'USD'
  | 'IQD'
  | 'TRY'
  | 'SAR'
  | 'AED'
  | 'JOD'
  | 'EGP'
  | 'KWD'
  | 'EUR'
  | 'GBP';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Exchange rate relative to 1 USD */
  rateFromUsd: number;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', label: 'USD — US Dollar', rateFromUsd: 1, decimals: 0 },
  { code: 'IQD', symbol: 'د.ع', label: 'IQD — Iraqi Dinar', rateFromUsd: 1310, decimals: 0 },
  { code: 'TRY', symbol: '₺', label: 'TRY — Turkish Lira', rateFromUsd: 35, decimals: 0 },
  { code: 'SAR', symbol: 'ر.س', label: 'SAR — Saudi Riyal', rateFromUsd: 3.75, decimals: 0 },
  { code: 'AED', symbol: 'د.إ', label: 'AED — UAE Dirham', rateFromUsd: 3.67, decimals: 0 },
  { code: 'JOD', symbol: 'د.أ', label: 'JOD — Jordanian Dinar', rateFromUsd: 0.71, decimals: 2 },
  { code: 'EGP', symbol: 'ج.م', label: 'EGP — Egyptian Pound', rateFromUsd: 50, decimals: 0 },
  { code: 'KWD', symbol: 'د.ك', label: 'KWD — Kuwaiti Dinar', rateFromUsd: 0.31, decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'EUR — Euro', rateFromUsd: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'GBP — British Pound', rateFromUsd: 0.79, decimals: 2 },
];

const CURRENCY_MAP: Record<string, CurrencyMeta> = CURRENCIES.reduce(
  (acc, c) => {
    acc[c.code] = c;
    return acc;
  },
  {} as Record<string, CurrencyMeta>,
);

const STORAGE_KEY = 'dentbridge_currency';

export function normalizeCurrency(code?: string): CurrencyCode {
  const upper = (code || 'USD').toUpperCase();
  if (upper in CURRENCY_MAP) return upper as CurrencyCode;
  return 'USD';
}

export function convertCurrency(
  amount: number,
  fromCurrency?: string,
  toCurrency?: string,
): number {
  if (!Number.isFinite(amount)) return 0;
  const fromMeta = CURRENCY_MAP[normalizeCurrency(fromCurrency)];
  const toMeta = CURRENCY_MAP[normalizeCurrency(toCurrency)];
  if (fromMeta.code === toMeta.code) return amount;
  const usdValue = amount / fromMeta.rateFromUsd;
  return usdValue * toMeta.rateFromUsd;
}

export function formatCurrencyAmount(
  amount: number,
  code?: string,
): string {
  const meta = CURRENCY_MAP[normalizeCurrency(code)];
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const rounded =
    meta.decimals === 0
      ? meta.code === 'IQD' && safeAmount >= 1000
        ? Math.round(safeAmount / 250) * 250
        : Math.round(safeAmount)
      : Number(safeAmount.toFixed(meta.decimals));

  const formattedNum = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: meta.decimals === 0 ? 0 : meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(rounded);

  if (meta.code === 'USD' || meta.code === 'EUR' || meta.code === 'GBP' || meta.code === 'TRY') {
    return `${meta.symbol}${formattedNum}`;
  }
  return `${formattedNum} ${meta.code}`;
}

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  currencies: CurrencyMeta[];
  convert: (amount: number, fromCurrency?: string, toCurrency?: string) => number;
  formatPrice: (amount: number, fromCurrency?: string) => string;
  formatNative: (amount: number, nativeCurrency?: string) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function getInitialCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeCurrency(saved);
  } catch {
    // ignore storage errors
  }
  return 'USD';
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(getInitialCurrency);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(normalizeCurrency(next));
  }, []);

  const formatPrice = useCallback(
    (amount: number, fromCurrency = 'USD') => {
      const converted = convertCurrency(amount, fromCurrency, currency);
      return formatCurrencyAmount(converted, currency);
    },
    [currency],
  );

  const formatNative = useCallback((amount: number, nativeCurrency = 'USD') => {
    return formatCurrencyAmount(amount, nativeCurrency);
  }, []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      currencies: CURRENCIES,
      convert: convertCurrency,
      formatPrice,
      formatNative,
    }),
    [currency, setCurrency, formatPrice, formatNative],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}
