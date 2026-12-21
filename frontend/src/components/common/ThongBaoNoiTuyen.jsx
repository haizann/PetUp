import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react';

const VARIANT_STYLES = {
  success: {
    box: 'bg-emerald-50/90 border-emerald-200 text-emerald-900',
    iconWrap: 'bg-emerald-100/80 text-emerald-600 border-emerald-200/80',
    Icon: CheckCircle2
  },
  error: {
    box: 'bg-rose-50/90 border-rose-200 text-rose-900',
    iconWrap: 'bg-rose-100/80 text-rose-600 border-rose-200/80',
    Icon: XCircle
  },
  warning: {
    box: 'bg-amber-50/90 border-amber-200 text-amber-900',
    iconWrap: 'bg-amber-100/80 text-amber-600 border-amber-200/80',
    Icon: AlertTriangle
  },
  info: {
    box: 'bg-sky-50/90 border-sky-200 text-sky-900',
    iconWrap: 'bg-sky-100/80 text-sky-600 border-sky-200/80',
    Icon: Info
  }
};

export default function ThongBaoNoiTuyen({ type = 'error', title, message, className = '' }) {
  if (!message) return null;
  const variant = VARIANT_STYLES[type] || VARIANT_STYLES.info;
  const { Icon } = variant;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs sm:text-[13px] leading-relaxed ${variant.box} ${className}`}
    >
      <span
        className={`mt-0.5 inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg border ${variant.iconWrap}`}
        aria-hidden="true"
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold leading-snug mb-0.5">{title}</p>}
        <p className="font-medium leading-relaxed break-words">{message}</p>
      </div>
    </div>
  );
}
