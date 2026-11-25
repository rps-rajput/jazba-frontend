export type ApiSuccess<T> = {
  data: T;
  meta: Record<string, unknown>;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details: unknown[];
  };
};

export type HealthData = {
  status: "ok" | "degraded";
  service: string;
  version: string;
  environment: string;
  database: "up" | "down";
  auth_configured: boolean;
};
