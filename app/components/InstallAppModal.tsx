"use client";

import React, { useEffect, useState } from "react";
import {
  Download,
  Smartphone,
  Share,
  MoreVertical,
  X,
  CheckCircle2,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface InstallAppModalProps {
  brandName: string;
  logoSrc: string;
  lang: "en" | "bn";
  isLight: boolean;
  pillBtnClass: string;
  surfaceClass: string;
  surfaceAltClass: string;
  titleTextClass: string;
  bodyTextClass: string;
  mutedTextClass: string;
  ctaClass: string;
  onNotify?: (msg: string) => void;
  apkHref?: string;
  compact?: boolean;
  buttonClassName?: string;
}

export default function InstallAppModal({
  brandName,
  logoSrc,
  lang,
  isLight,
  pillBtnClass,
  surfaceClass,
  surfaceAltClass,
  titleTextClass,
  bodyTextClass,
  mutedTextClass,
  ctaClass,
  onNotify,
  apkHref,
  compact = false,
  buttonClassName,
}: InstallAppModalProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkStandalone = () => {
      const standaloneMatch =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean(
          (window.navigator as Navigator & { standalone?: boolean }).standalone
        );
      setIsStandalone(standaloneMatch);
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setIsModalOpen(false);
      onNotify?.(
        lang === "bn"
          ? `${brandName} অ্যাপ হোম স্ক্রিনে ইনস্টল হয়েছে!`
          : `${brandName} app installed to your device!`
      );
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [brandName, lang, onNotify]);

  const handleInstallTrigger = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setDeferredPrompt(null);
        }
        return;
      } catch {
        // Fallback to modal guide if prompt is unavailable
      }
    }
    setIsModalOpen(true);
  };

  if (isStandalone) {
    return null;
  }

  const defaultButtonClass = compact
    ? `h-8 px-3.5 rounded-lg text-xs font-bold leading-none inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${pillBtnClass}`
    : `inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${pillBtnClass}`;

  return (
    <>
      <button
        type="button"
        onClick={handleInstallTrigger}
        className={buttonClassName || defaultButtonClass}
      >
        <Download
          className={compact ? "w-3.5 h-3.5 shrink-0" : "w-4 h-4 shrink-0"}
        />
        <span>
          {compact
            ? lang === "bn"
              ? "অ্যাপ ইনস্টল"
              : "Install App"
            : lang === "bn"
            ? "অ্যাপ ইনস্টল করুন"
            : "Install App"}
        </span>
      </button>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className={`w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto ${surfaceClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={logoSrc}
                  alt={brandName}
                  className="w-11 h-11 rounded-xl object-contain shrink-0 border border-zinc-200 dark:border-zinc-800 p-1"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                />
                <div className="min-w-0">
                  <h3
                    className={`text-base sm:text-lg font-bold truncate ${titleTextClass}`}
                  >
                    {lang === "bn"
                      ? `${brandName} অ্যাপ ইনস্টল গাইড`
                      : `Install ${brandName} App`}
                  </h3>
                  <p className={`text-xs mt-0.5 ${mutedTextClass}`}>
                    {lang === "bn"
                      ? "দ্রুত শপিং, অফার ও অর্ডার ট্র্যাকিংয়ের জন্য হোম স্ক্রিনে রাখুন।"
                      : "Add to your home screen for a faster, full-screen shopping experience."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close install guide"
                className={`p-1.5 rounded-lg shrink-0 cursor-pointer ${pillBtnClass}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Steps */}
            <div className="space-y-3">
              <div className={`rounded-xl p-3.5 space-y-2 ${surfaceAltClass}`}>
                <div className="flex items-center gap-2">
                  <Smartphone
                    className={`w-4 h-4 shrink-0 ${titleTextClass}`}
                  />
                  <p
                    className={`text-xs sm:text-sm font-bold ${titleTextClass}`}
                  >
                    {lang === "bn"
                      ? "Android (Chrome / Edge)"
                      : "Android (Chrome / Edge)"}
                  </p>
                </div>
                <ol
                  className={`list-decimal pl-4 space-y-1 text-xs ${bodyTextClass}`}
                >
                  <li>
                    {lang === "bn" ? (
                      <>
                        ব্রাউজারের ওপরে ডানদিকে মেনু (
                        <MoreVertical className="w-3.5 h-3.5 inline" />
                        ) ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the browser menu (
                        <MoreVertical className="w-3.5 h-3.5 inline" />
                        ) at the top right.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Install app</strong> বা{" "}
                        <strong>Add to Home screen</strong> সিলেক্ট করুন।
                      </>
                    ) : (
                      <>
                        Select <strong>Install app</strong> or{" "}
                        <strong>Add to Home screen</strong>.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Install</strong> চাপলেই হোম স্ক্রিনে{" "}
                        <strong>{brandName}</strong> আইকন চলে আসবে।
                      </>
                    ) : (
                      <>
                        Tap <strong>Install</strong> to add{" "}
                        <strong>{brandName}</strong> to your home screen.
                      </>
                    )}
                  </li>
                </ol>
              </div>

              <div className={`rounded-xl p-3.5 space-y-2 ${surfaceAltClass}`}>
                <div className="flex items-center gap-2">
                  <Share className={`w-4 h-4 shrink-0 ${titleTextClass}`} />
                  <p
                    className={`text-xs sm:text-sm font-bold ${titleTextClass}`}
                  >
                    {lang === "bn"
                      ? "iPhone / iPad (Safari)"
                      : "iPhone / iPad (Safari)"}
                  </p>
                </div>
                <ol
                  className={`list-decimal pl-4 space-y-1 text-xs ${bodyTextClass}`}
                >
                  <li>
                    {lang === "bn" ? (
                      <>
                        Safari-এর <strong>Share</strong> বাটনে ট্যাপ করুন।
                      </>
                    ) : (
                      <>
                        Tap the <strong>Share</strong> button in Safari.
                      </>
                    )}
                  </li>
                  <li>
                    {lang === "bn" ? (
                      <>
                        <strong>Add to Home Screen</strong> নির্বাচন করে{" "}
                        <strong>Add</strong> চাপুন।
                      </>
                    ) : (
                      <>
                        Choose <strong>Add to Home Screen</strong> and tap{" "}
                        <strong>Add</strong>.
                      </>
                    )}
                  </li>
                </ol>
              </div>

              {apkHref && (
                <div
                  className={`rounded-xl p-3.5 flex items-center justify-between gap-3 ${surfaceAltClass}`}
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-bold ${titleTextClass}`}>
                      {lang === "bn"
                        ? "সরাসরি APK ফাইল"
                        : "Direct Android APK"}
                    </p>
                    <p className={`text-[11px] truncate ${mutedTextClass}`}>
                      {lang === "bn"
                        ? "Android-এ সরাসরি ইনস্টল করতে পারেন"
                        : "Download the standalone APK package"}
                    </p>
                  </div>
                  <a
                    href={apkHref}
                    download
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold shrink-0 transition ${ctaClass}`}
                  >
                    {lang === "bn" ? "APK ডাউনলোড" : "Download APK"}
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] ${mutedTextClass}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                {lang === "bn"
                  ? "সম্পূর্ণ ফ্রি ও লাইটওয়েট"
                  : "Free & instant access"}
              </span>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${ctaClass}`}
              >
                {lang === "bn" ? "ঠিক আছে" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}