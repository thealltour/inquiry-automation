export type RegisterPushDeviceRequestDto = {
  deviceToken: string;
  platform?: "ios" | "android";
};

export type RegisterPushDeviceResponseDto = {
  ok?: boolean;
};
