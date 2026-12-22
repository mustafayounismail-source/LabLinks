import { Bell, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  title: string;
  body: string;
  onClick?: () => void;
}

interface ToastShelfProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastShelf({ toasts, onDismiss }: ToastShelfProps) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 end-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-slate-900 text-white rounded-xl p-4 shadow-lg border border-slate-800 flex items-start gap-3"
        >
          <Bell className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          <div
            className={`flex-1 min-w-0 ${t.onClick ? 'cursor-pointer' : ''}`}
            onClick={() => {
              t.onClick?.();
              onDismiss(t.id);
            }}
          >
            <p className="text-sm font-semibold text-white truncate">{t.title}</p>
            <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{t.body}</p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
