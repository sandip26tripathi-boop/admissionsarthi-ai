"use client";

import { useEffect, useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { getPublicTurnstileEnv } from "@/lib/env";
import { Language } from "@/types/edupath";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      appearance?: "always" | "execute" | "interaction-only";
      theme?: "auto" | "light" | "dark";
      size?: "normal" | "compact" | "flexible";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    }
  ) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __sarthiTurnstileReady?: Promise<void>;
  }
}

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (window.__sarthiTurnstileReady) return window.__sarthiTurnstileReady;

  window.__sarthiTurnstileReady = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      "sarthi-turnstile-script"
    ) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () =>
        reject(new Error("Turnstile script failed"))
      );
      return;
    }

    const script = document.createElement("script");
    script.id = "sarthi-turnstile-script";
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Turnstile script failed"));
    document.head.appendChild(script);
  });

  return window.__sarthiTurnstileReady;
}

interface TurnstileWidgetProps {
  lang: Language;
  resetKey?: number;
  onTokenChange: (token: string | null) => void;
  onError?: () => void;
}

export function TurnstileWidget({
  lang,
  resetKey = 0,
  onTokenChange,
  onError,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { siteKey, isConfigured } = getPublicTurnstileEnv();

  useEffect(() => {
    if (!isConfigured || !siteKey) return;
    let mounted = true;
    let widgetId: string | null = null;

    loadTurnstileScript()
      .then(() => {
        if (!mounted || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          appearance: "interaction-only",
          theme: "auto",
          size: "flexible",
          callback: (token: string) => {
            if (mounted) onTokenChange(token);
          },
          "expired-callback": () => {
            if (mounted) onTokenChange(null);
          },
          "error-callback": () => {
            if (mounted) {
              onTokenChange(null);
              onError?.();
            }
          },
        });
      })
      .catch(() => {
        if (mounted) {
          onTokenChange(null);
          onError?.();
        }
      });

    return () => {
      mounted = false;
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConfigured, siteKey, resetKey]);

  if (!isConfigured) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} />
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1E6B52] dark:text-emerald-300">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>
          {lang === "hi"
            ? "Cloudflare Turnstile द्वारा स्वचालित बॉट सुरक्षा सक्रिय"
            : "Protected by Cloudflare Turnstile anti-bot verification"}
        </span>
      </p>
    </div>
  );
}
