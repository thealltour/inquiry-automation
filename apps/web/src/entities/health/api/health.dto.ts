export type HealthDto = {
  ok?: boolean;
  service?: string;
  timestamp?: string;
  version?: string;
  checks?: {
    process?: string;
    db?: string;
  };
};
