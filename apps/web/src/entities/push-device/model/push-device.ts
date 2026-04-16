export type PushDeviceRegistration = {
  deviceToken: string;
  platform: "ios" | "android";
  operatorId?: string;
  lastRegisteredAt?: string;
};
