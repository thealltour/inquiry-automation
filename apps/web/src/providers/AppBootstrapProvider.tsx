"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/entities/settings/store/settings.store";

export function AppBootstrapProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const setHydrated = useSettingsStore((state) => state.setHydrated);

  useEffect(() => {
    void useSettingsStore.persist.rehydrate();

    const unsub = useSettingsStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });

    return () => {
      unsub();
    };
  }, [setHydrated]);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister();
        });
      });
      return;
    }

    void navigator.serviceWorker.register("/sw.js", { scope: "/" });
  }, []);

  return <>{children}</>;
}
