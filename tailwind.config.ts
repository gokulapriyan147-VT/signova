import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#050816",
        navy: { 900: "#070b24", 800: "#0b1130", 700: "#121a45" },
        violet2: "#8b5cf6",
        cyan2: "#22d3ee",
        blue2: "#3b82f6",
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      boxShadow: { glow: "0 0 60px rgba(99,102,241,.35)" },
    },
  },
  plugins: [],
};
export default config;
