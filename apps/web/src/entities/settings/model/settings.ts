export type SettingsState = {
  apiBaseURL: string;
  operatorId: string;
  pushToken?: string;
  lastRegisteredPushToken?: string;
  lastRegisteredAt?: string;
};

export type SettingsStoreActions = {
  setApiBaseURL: (value: string) => void;
  resetApiBaseURL: () => void;
  setOperatorId: (value: string) => void;
  setPushToken: (value?: string) => void;
  setLastRegisteredPushToken: (value?: string) => void;
  setLastRegisteredAt: (value?: string) => void;
};
