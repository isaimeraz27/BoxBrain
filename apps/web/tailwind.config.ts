import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        box: {
          bg: "#0f1419",
          panel: "#1a2332",
          accent: "#3b82f6",
          warn: "#f59e0b",
          danger: "#ef4444",
          ok: "#22c55e",
        },
      },
    },
  },
  plugins: [],
};

export default config;
