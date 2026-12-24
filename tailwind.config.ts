import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6E8E4",
        shell: "#F7EDE9",
        panel: "#EDD5D1",
        deep: "#E2C1BC",
        white: "#FBF4F1",
        ink: "#241614",
        muted: "#7D6660",
        line: "#E2C8C3",
        accent: "#AE5A66",
        blush: "#EEDACF",
        rose: "#C87F89",
        steel: "#4E5454",
        silver: {
          50: "#E4E8E8",
          100: "#CCD1D1",
          200: "#C0C6C6",
          300: "#B0B6B6",
          400: "#99A0A0",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        widest: "0.22em",
      },
      maxWidth: {
        editorial: "1440px",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        marquee: "marquee 38s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
