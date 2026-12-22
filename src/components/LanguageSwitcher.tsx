import { Globe } from 'lucide-react';
import { LANGUAGES, useI18n, type Language } from '../lib/i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { lang, setLang } = useI18n();

  return (
    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0">
      <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as Language)}
        className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer pr-1"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {compact ? l.short : l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
