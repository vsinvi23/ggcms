import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1F4D3A", 700: "#17392b", 50: "#eaf1ed" },
        sage: { DEFAULT: "#7A9E7E", 100: "#e6eee6" },
        cream: "#FAF6EE",
        surface: "#FFFFFF",
        gold: { DEFAULT: "#C79A3B", 700: "#8a6516" },
        clay: "#7A4E2D",
        ink: "#20261F",
        trust: "#2F6F6A",
        danger: "#B3261E",
      },
      fontFamily: {
        // System stacks keep the build offline-safe. To self-host fonts, add @font-face in globals.css.
        serif: ["'Iowan Old Style'", "'Palatino Linotype'", "Palatino", "Georgia", "serif"],
        sans: ["system-ui", "-apple-system", "'Segoe UI'", "Roboto", "'Helvetica Neue'", "Arial", "sans-serif"],
      },
      borderRadius: { card: "1.25rem", pill: "999px" },
      boxShadow: { soft: "0 8px 30px -12px rgba(31,77,58,0.18)" },
    },
  },
  plugins: [],
};
export default config;
