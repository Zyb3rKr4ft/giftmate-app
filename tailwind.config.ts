import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        rose: { DEFAULT: "#FF2D55", deep: "#E51E49", pale: "#FFF5F7" },
        forest: "#16A34A",
        gold: "#FFB800",
        ink: "#0B0B14",
      },
      fontFamily: {
        heading: ["Poppins", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
      boxShadow: {
        soft: "0 16px 50px rgba(48, 18, 30, .08)",
      },
    },
  },
  plugins: [],
};

export default config;
