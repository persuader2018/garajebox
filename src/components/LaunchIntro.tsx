"use client";

import React, { useEffect, useState } from "react";
import { Car } from "lucide-react";

const INTRO_SESSION_KEY = "garajebox_intro_seen_v3";

export function LaunchIntro() {
  const [phase, setPhase] = useState<"hidden" | "show" | "exiting">("hidden");

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detectar Android WebView (o Capacitor) para añadir padding superior si el dispositivo
    // todavía tiene una versión antigua del envoltorio nativo sin insets aplicados.
    const ua = navigator.userAgent || "";
    const isAndroidWv =
      /\bwv\b/i.test(ua) ||
      (/Android/i.test(ua) &&
        ((window as unknown as { Capacitor?: unknown }).Capacitor !== undefined ||
          window.matchMedia("(display-mode: standalone)").matches));
    if (isAndroidWv) {
      document.documentElement.classList.add("is-android-webview");
    }

    const params = new URLSearchParams(window.location.search);
    const forceWelcome = params.get("welcome") === "1";
    const alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";

    if (!forceWelcome && alreadySeen) {
      return;
    }

    window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    if (forceWelcome) {
      params.delete("welcome");
      const cleanUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }${window.location.hash}`;
      window.history.replaceState({}, "", cleanUrl);
    }

    const showTimer = setTimeout(() => setPhase("show"), 10);
    const exitTimer = setTimeout(() => setPhase("exiting"), 1350);
    const hideTimer = setTimeout(() => setPhase("hidden"), 1780);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      onClick={() => setPhase("hidden")}
      role="presentation"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 cursor-pointer select-none pro-surface-premium ${
        phase === "exiting" ? "animate-intro-exit" : ""
      }`}
    >
      <div className="relative flex items-center justify-center w-28 h-28">
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="3.5"
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="url(#gbIntroGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            className="animate-intro-ring"
          />
          <defs>
            <linearGradient id="gbIntroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF4D73" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
        </svg>

        <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center animate-reveal">
          <Car className="w-8 h-8 text-white" />
        </div>
      </div>

      <div className="mt-6 text-center animate-reveal delay-1">
        <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          GarajeBox
        </p>
        <p className="text-sm text-white/75 mt-1.5 tracking-wide">
          Tu garaje, elevado.
        </p>
      </div>
    </div>
  );
}
