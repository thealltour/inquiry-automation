"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  SettingsState,
  SettingsStoreActions,
} from "@/entities/settings/model/settings";
import { getDefaultApiBaseURL, normalizeBaseURL } from "@/shared/config/env";

type SettingsStore = SettingsState &
  SettingsStoreActions & {
  hasHydrated: boolean;
  setHydrated: (value: boolean) => void;
  setSettings: (settings: Partial<SettingsState>) => void;
};

const normalizeString = (value?: string) => (value ?? "").trim();
const normalizeOptionalString = (value?: string) => {
  const normalized = (value ?? "").trim();
  return normalized === "" ? undefined : normalized;
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      apiBaseURL: "",
      operatorId: "",
      pushToken: undefined,
      lastRegisteredPushToken: undefined,
      lastRegisteredAt: undefined,
      hasHydrated: false,
      setHydrated: (value) => set({ hasHydrated: value }),
      setApiBaseURL: (value) =>
        set({
          apiBaseURL: normalizeBaseURL(value),
        }),
      resetApiBaseURL: () =>
        set({
          apiBaseURL: "",
        }),
      setOperatorId: (value) =>
        set({
          operatorId: normalizeString(value),
        }),
      setPushToken: (value) =>
        set({
          pushToken: normalizeOptionalString(value),
        }),
      setLastRegisteredPushToken: (value) =>
        set({
          lastRegisteredPushToken: normalizeOptionalString(value),
        }),
      setLastRegisteredAt: (value) =>
        set({
          lastRegisteredAt: normalizeOptionalString(value),
        }),
      setSettings: (settings) =>
        set((state) => ({
          ...state,
          apiBaseURL:
            settings.apiBaseURL !== undefined
              ? normalizeBaseURL(settings.apiBaseURL)
              : state.apiBaseURL,
          operatorId:
            settings.operatorId !== undefined
              ? normalizeString(settings.operatorId)
              : state.operatorId,
          pushToken:
            settings.pushToken !== undefined
              ? normalizeOptionalString(settings.pushToken)
              : state.pushToken,
          lastRegisteredPushToken:
            settings.lastRegisteredPushToken !== undefined
              ? normalizeOptionalString(settings.lastRegisteredPushToken)
              : state.lastRegisteredPushToken,
          lastRegisteredAt:
            settings.lastRegisteredAt !== undefined
              ? normalizeOptionalString(settings.lastRegisteredAt)
              : state.lastRegisteredAt,
        })),
    }),
    {
      name: "web.settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        apiBaseURL: state.apiBaseURL,
        operatorId: state.operatorId,
        pushToken: state.pushToken,
        lastRegisteredPushToken: state.lastRegisteredPushToken,
        lastRegisteredAt: state.lastRegisteredAt,
      }),
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);

export const settingsSelectors = {
  storedApiBaseURL: (state: SettingsStore) => state.apiBaseURL,
  operatorId: (state: SettingsStore) => state.operatorId,
  pushToken: (state: SettingsStore) => state.pushToken,
  lastRegisteredPushToken: (state: SettingsStore) => state.lastRegisteredPushToken,
  lastRegisteredAt: (state: SettingsStore) => state.lastRegisteredAt,
  hasHydrated: (state: SettingsStore) => state.hasHydrated,
};

export function getDefaultSettingsValues() {
  return {
    apiBaseURL: getDefaultApiBaseURL(),
  };
}
