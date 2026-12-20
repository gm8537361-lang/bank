import { CheckCircle2, Clock, AlertCircle, XCircle, MinusCircle } from 'lucide-react';

interface StatusTextProps {
  status: string;
}

/**
 * Zero-pill semantic status label paired with an accessible icon (never color alone).
 */
export function StatusText({ status }: StatusTextProps) {
  const s = status.toLowerCase();
  if (
    s === 'active' ||
    s === 'completed' ||
    s === 'approved' ||
    s === 'reconciled' ||
    s === 'present' ||
    s === 'success'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (
    s === 'pending' ||
    s === 'kyc pending' ||
    s === 'open' ||
    s === 'on leave' ||
    s === 'leave' ||
    s === 'half day' ||
    s === 'dormant'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  }
  if (s === 'rejected' || s === 'failed' || s === 'absent' || s === 'variance noted' || s === 'frozen') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        {s === 'variance noted' ? (
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <XCircle className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
      <MinusCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
