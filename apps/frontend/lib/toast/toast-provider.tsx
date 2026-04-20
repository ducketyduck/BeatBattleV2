"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { PresenceTone, QueuedToast, ToastPayload } from "./types";

type ToastContextValue = {
  show: (payload: ToastPayload) => string;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function defaultDuration(payload: ToastPayload): number {
  switch (payload.kind) {
    case "error":
      return 14_000;
    case "presence":
      return 3200;
  }
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<QueuedToast[]>([]);
  const [mounted, setMounted] = useState(false);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = useCallback((id: string) => {
    const t = timeoutsRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const show = useCallback(
    (payload: ToastPayload) => {
      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const duration =
        payload.duration ?? defaultDuration(payload);

      setToasts((prev) => [...prev, { id, ...payload }]);

      if (duration > 0) {
        const tid = setTimeout(() => dismiss(id), duration);
        timeoutsRef.current.set(id, tid);
      }
      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach((tid) => clearTimeout(tid));
      timeoutsRef.current.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      show,
      dismiss,
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <ToastHost toasts={toasts} onDismiss={dismiss} />,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return useMemo(
    () => ({
      show: ctx.show,
      dismiss: ctx.dismiss,
      error: (message: string, hint?: string) =>
        ctx.show({ kind: "error", message, hint }),
      presence: (tone: PresenceTone, message: string) =>
        ctx.show({ kind: "presence", tone, message }),
    }),
    [ctx],
  );
}

function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: QueuedToast[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="bb-toast-host pointer-events-none fixed top-4 left-1/2 z-[200] flex max-w-[min(92vw,22rem)] -translate-x-1/2 flex-col gap-2"
      aria-relevant="additions text"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: QueuedToast;
  onDismiss: () => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const role = toast.kind === "error" ? "alert" : "status";

  if (toast.kind === "error") {
    return (
      <div
        role={role}
        aria-live="assertive"
        className={`bb-toast bb-toast--error pointer-events-auto ${visible ? "bb-toast--visible" : ""}`}
      >
        <p className="bb-toast__msg bb-text-depth font-sans text-[0.74rem] leading-snug text-bb-ink">
          {toast.message}
        </p>
        {toast.hint ? (
          <p className="bb-toast__hint mt-1.5 font-sans text-[0.65rem] leading-snug text-bb-muted-strong">
            {toast.hint}
          </p>
        ) : null}
        <div className="bb-toast__actions mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            className="bb-menu-item border border-bb-border/60 bg-transparent px-2 py-1 font-sans text-[0.52rem] uppercase tracking-[0.06em] text-bb-ink"
            onClick={onDismiss}
          >
            Dismiss
          </button>
        </div>
      </div>
    );
  }

  if (toast.kind === "presence") {
    const toneClass = `bb-toast--presence-${toast.tone}`;
    return (
      <div
        role={role}
        aria-live="polite"
        className={`bb-toast bb-toast--presence ${toneClass} pointer-events-auto ${visible ? "bb-toast--visible" : ""}`}
      >
        <p className="bb-toast__msg bb-text-depth font-sans text-[0.8rem] leading-snug text-bb-ink">
          {toast.message}
        </p>
      </div>
    );
  }

  return null;
}
