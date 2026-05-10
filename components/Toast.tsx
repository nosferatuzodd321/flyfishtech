"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

type ToastKind = "success" | "error" | "info";
type Toast = { id: number; message: string; kind: ToastKind };

type Ctx = {
  show: (message: string, kind?: ToastKind) => void;
};

const ToastCtx = createContext<Ctx | null>(null);

export function useToast(): Ctx {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, kind: ToastKind = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setClosing(true), 3100);
    return () => clearTimeout(t);
  }, []);
  const colors =
    toast.kind === "success"
      ? "border-accent/40 bg-accent/10 text-accent"
      : toast.kind === "error"
        ? "border-red-500/40 bg-red-500/10 text-red-300"
        : "border-border-strong bg-bg-card text-gray-200";
  return (
    <div
      className={`pointer-events-auto min-w-[260px] max-w-sm rounded-xl border px-4 py-3 shadow-xl backdrop-blur transition-all ${colors} ${
        closing ? "opacity-0 translate-x-4" : "animate-toast-in"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Icon kind={toast.kind} />
        <div className="text-sm font-medium leading-snug">{toast.message}</div>
      </div>
    </div>
  );
}

function Icon({ kind }: { kind: ToastKind }) {
  if (kind === "success") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5" fill="none">
        <path
          d="M5 12l4 4L19 7"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "error") {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5" fill="none">
        <path
          d="M6 6l12 12M6 18L18 6"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 8v5M12 16h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
