import { useState, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

const TOAST_DURATION_MS = 4000;

export function useToast() {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'info',
    visible: false,
  });

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    setToast({ message, type, visible: true });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  // Auto-dismiss after TOAST_DURATION_MS
  useEffect(() => {
    if (!toast.visible) return;

    const timer = setTimeout(() => {
      hideToast();
    }, TOAST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [toast.visible, hideToast]);

  return { toast, showToast, hideToast };
}