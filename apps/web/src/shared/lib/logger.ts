const isDev = process.env.NODE_ENV === "development";

export const logger = {
  debug(message: string, details?: Record<string, unknown>) {
    if (!isDev) {
      return;
    }

    if (details) {
      console.debug(`[web] ${message}`, details);
      return;
    }

    console.debug(`[web] ${message}`);
  },
};
