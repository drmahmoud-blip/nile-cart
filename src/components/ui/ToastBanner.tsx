import React from 'react';
import { CheckCircle2, AlertCircle, Bell, X } from 'lucide-react';

export type ToastMessage = {
  id: string;
  message: string;
  tone?: 'success' | 'error' | 'info';
};

export const ToastBanner: React.FC<{
  toast: ToastMessage | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const toneStyles =
    toast.tone === 'error'
      ? 'bg-[#B12704] text-white'
      : toast.tone === 'info'
        ? 'bg-[#131F2A] text-white'
        : 'bg-[#067D62] text-white';

  const Icon =
    toast.tone === 'error' ? AlertCircle : toast.tone === 'info' ? Bell : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 max-w-sm shadow-lg rounded-md overflow-hidden"
    >
      <div className={`flex items-center gap-3 px-4 py-3 text-sm font-medium ${toneStyles}`}>
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="flex-1">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded hover:bg-white/15 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
