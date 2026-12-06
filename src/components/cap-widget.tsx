"use client";

import { useEffect, useRef, useState } from "react";

import { CircleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const CAP_WIDGET_VERSION = "0.1.65";
const CAP_WIDGET_SCRIPT_ID = "cap-widget-script";
let capWidgetPromise: Promise<void> | null = null;

function loadCapWidget(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Cap widget is browser-only."));
  }
  if (window.customElements.get("cap-widget")) {
    return Promise.resolve();
  }
  if (capWidgetPromise !== null) {
    return capWidgetPromise;
  }
  capWidgetPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(CAP_WIDGET_SCRIPT_ID);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = CAP_WIDGET_SCRIPT_ID;
    script.src = `https://cdn.jsdelivr.net/npm/cap-widget@${CAP_WIDGET_VERSION}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load Cap widget."));
    document.head.appendChild(script);
  });
  return capWidgetPromise;
}

interface CapWidgetProps {
  endpoint: string;
  onToken: (token: string | null) => void;
}

export function CapWidget({ endpoint, onToken }: CapWidgetProps) {
  const widgetRef = useRef<HTMLElement | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadCapWidget()
      .then(() => {
        if (!cancelled) {
          setLoadError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const widget = widgetRef.current;
    if (!widget) {
      return;
    }
    const handleSolve = (event: Event) => {
      const token = (event as CustomEvent<{ token?: string }>).detail?.token;
      onToken(token ?? null);
    };
    const handleReset = () => onToken(null);
    const handleError = () => onToken(null);

    widget.addEventListener("solve", handleSolve);
    widget.addEventListener("reset", handleReset);
    widget.addEventListener("error", handleError);
    return () => {
      widget.removeEventListener("solve", handleSolve);
      widget.removeEventListener("reset", handleReset);
      widget.removeEventListener("error", handleError);
    };
  }, [onToken]);

  if (loadError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>CAPTCHA gagal dimuat</AlertTitle>
        <AlertDescription>Muat ulang halaman lalu coba lagi.</AlertDescription>
      </Alert>
    );
  }

  return <cap-widget ref={widgetRef} required data-cap-api-endpoint={endpoint} />;
}
