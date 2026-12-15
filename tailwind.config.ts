import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        sandalwood: {
          bg: "#F6F1E7",
          card: "#FFFDF9",
          border: "#E5D9C5",
        },
        espresso: {
          DEFAULT: "#2C1810",
          hover: "#3E2318",
          cocoa: "#140D0A",
          card: "#221611",
        },
        bronze: {
          DEFAULT: "#B47B2B",
          light: "#D4A359",
        },
        sage: {
          DEFAULT: "#1E6B52",
        },
      },
    },
  },
  plugins: [],
};

export default config;
