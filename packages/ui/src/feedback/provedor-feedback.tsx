'use client';

import { Toaster } from 'sonner';

/** Onde os toasts aparecem: canto inferior direito, no máximo 3 visíveis (CASCA-25). */
export function ProvedorFeedback() {
  return <Toaster position="bottom-right" visibleToasts={3} toastOptions={{ unstyled: true, className: 'w-full' }} />;
}
