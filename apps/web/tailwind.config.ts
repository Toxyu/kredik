import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#0B3D2E",
        gold: "#C9A227",
        mist: "#F6F7F9",
      },
      boxShadow: { card: "0 12px 40px rgba(18, 38, 31, 0.07)" },
    },
  },
  plugins: [],
};

export default config;
