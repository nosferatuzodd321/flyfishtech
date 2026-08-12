"use client";

import { useEffect, useState } from "react";
import { useToast } from "./Toast";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const bytes = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) bytes[i] = rawData.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}

type State = "unsupported" | "unconfigured" | "loading" | "denied" | "subscribed" | "unsubscribed";

export default function PushSubscribeButton() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  // Check current subscription state on mount
  useEffect(() => {
    if (!VAPID_PUBLIC_KEY) {
      setState("unconfigured");
      return;
    }
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setState("unsupported");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (cancelled) return;
        if (existing) {
          setState("subscribed");
        } else {
          const perm = Notification.permission;
          setState(perm === "denied" ? "denied" : "unsubscribed");
        }
      } catch {
        if (!cancelled) setState("unsupported");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function subscribe() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });
      if (res.ok) {
        setState("subscribed");
      } else {
        await sub.unsubscribe();
        show("Couldn't enable notifications. Please try again.", "error");
      }
    } catch (e) {
      console.error("[push] subscribe error:", e);
      show("Couldn't enable notifications. Please try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function unsubscribe() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setState("unsubscribed");
    } catch (e) {
      console.error("[push] unsubscribe error:", e);
    } finally {
      setBusy(false);
    }
  }

  // Don't render anything if push isn't configured or supported
  if (state === "unconfigured" || state === "unsupported" || state === "loading") {
    return null;
  }

  if (state === "denied") {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500 px-1">
        <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0">
          <path
            d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Notifications blocked — enable them in browser settings
      </div>
    );
  }

  const isOn = state === "subscribed";

  return (
    <button
      onClick={isOn ? unsubscribe : subscribe}
      disabled={busy}
      className={`flex items-center gap-2 text-sm px-3 py-2 rounded-xl border transition-all ${
        isOn
          ? "bg-accent/10 border-accent/30 text-accent hover:bg-accent/15"
          : "bg-bg-raised border-border text-gray-300 hover:bg-bg-hover hover:border-border-strong"
      } disabled:opacity-50`}
    >
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 shrink-0">
        <path
          d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 20a2 2 0 0 0 4 0"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {isOn && (
          <circle cx="18" cy="8" r="3" fill="currentColor" className="text-accent" />
        )}
      </svg>
      {busy ? "…" : isOn ? "Notifications on" : "Enable notifications"}
    </button>
  );
}
