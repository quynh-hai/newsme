'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
  confirmAction: (options: ConfirmOptions | string) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const nextIdRef = useRef(1);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      setTimeout(() => dismissToast(id), 3200);
    },
    [dismissToast]
  );

  const confirmAction = useCallback((options: ConfirmOptions | string): Promise<boolean> => {
    const normalized: ConfirmOptions =
      typeof options === 'string' ? { message: options } : options;
    setConfirmState(normalized);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const handleConfirmChoice = (accepted: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setConfirmState(null);
    if (resolve) resolve(accepted);
  };

  return (
    <ToastContext.Provider value={{ showToast, confirmAction }}>
      {children}

      {/* Toast stack (phía trên thanh điều hướng đáy) */}
      <div
        aria-live="polite"
        className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border shadow-lg text-xs font-medium backdrop-blur-md transition-all ${
              item.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100'
                : item.type === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-100'
                : 'bg-card/95 border-border text-foreground'
            }`}
          >
            {item.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {item.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
            {item.type === 'info' && <Info className="w-4 h-4 text-primary shrink-0" />}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              onClick={() => dismissToast(item.id)}
              className="p-0.5 rounded-md opacity-70 hover:opacity-100 transition-opacity"
              aria-label="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Confirm modal thay thế window.confirm() */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-card border border-border shadow-2xl rounded-2xl max-w-xs w-full p-4 space-y-3">
            <h3 className="text-sm font-bold text-foreground">
              {confirmState.title || 'Xác nhận thao tác'}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => handleConfirmChoice(false)}
                className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-medium transition-colors"
              >
                {confirmState.cancelLabel || 'Hủy'}
              </button>
              <button
                onClick={() => handleConfirmChoice(true)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shadow-xs ${
                  confirmState.destructive
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                }`}
              >
                {confirmState.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
