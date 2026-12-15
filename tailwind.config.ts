import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0B192C",
          800: "#132743",
          700: "#1E3A5F",
        },
        ivory: {
          50: "#FAF8F5",
          100: "#F3EFE8",
          200: "#E6DFD3",
        },
        champagne: {
          400: "#D4AF37",
          500: "#C59B27",
          600: "#A6801B",
        },
      },
    },
  },
  plugins: [],
};

export default config;
