import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        app: {
          background: "#f7f8fa",
          surface: "#ffffff",
          border: "#e5e7eb",
          muted: "#6b7280",
          accent: "#2563eb",
        },
      },
      boxShadow: {
        soft: "0 8px 24px rgba(15, 23, 42, 0.06)",
      },
    },
  },
};

export default config;
