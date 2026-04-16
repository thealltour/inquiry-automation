"use client";

export function isStandaloneMode() {
  if (typeof window === "undefined") {
    return false;
  }

  const mediaStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const navigatorStandalone =
    typeof window.navigator !== "undefined" &&
    "standalone" in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

  return mediaStandalone || navigatorStandalone;
}

export function supportsNotifications() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function supportsServiceWorker() {
  return typeof window !== "undefined" && "serviceWorker" in navigator;
}

export function detectMobilePushPlatform(): "ios" | "android" {
  if (typeof navigator === "undefined") {
    return "ios";
  }

  const userAgent = navigator.userAgent.toLowerCase();
  return userAgent.includes("android") ? "android" : "ios";
}
