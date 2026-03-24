import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effcf8",
          100: "#d7f7ee",
          200: "#b2efde",
          300: "#7de3c8",
          400: "#42d1ad",
          500: "#1db28f",
          600: "#138f74",
          700: "#12735f",
          800: "#145c4e",
          900: "#144c42"
        }
      },
      boxShadow: {
        soft: "0 20px 50px rgba(15, 23, 42, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
