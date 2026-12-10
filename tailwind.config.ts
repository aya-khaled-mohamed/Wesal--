import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Refined Qena Governorate Official Visual Identity Palette
        wesal: {
          petrol: "#087681",
          "petrol-dark": "#055A63",
          "petrol-deep": "#04424A",
          turquoise: "#087F83",
          "turquoise-light": "#129B9D",
          palm: "#168B54",
          "palm-dark": "#106E42",
          gold: "#C9A66B",
          "gold-light": "#E6D2AE",
          "gold-dark": "#9E7E46",
          orange: "#F5A23A",
          "orange-dark": "#D98620",
          ivory: "#F8F5ED",
          "ivory-warm": "#F1EBE0",
          "ivory-card": "#FFFDF9",
          charcoal: "#253638",
          "charcoal-muted": "#4F6467",
          border: "#E2DACB",
        },
      },
      fontFamily: {
        sans: ["var(--font-ibm-arabic)", "IBM Plex Sans Arabic", "Tajawal", "system-ui", "sans-serif"],
        display: ["var(--font-alexandria)", "Alexandria", "IBM Plex Sans Arabic", "sans-serif"],
      },
      boxShadow: {
        editorial: "0 10px 30px -10px rgba(8, 118, 129, 0.12), 0 4px 12px -4px rgba(37, 54, 56, 0.06)",
        "editorial-lg": "0 20px 45px -15px rgba(8, 118, 129, 0.18), 0 8px 20px -6px rgba(37, 54, 56, 0.08)",
        card: "0 2px 10px rgba(37, 54, 56, 0.05), 0 1px 3px rgba(37, 54, 56, 0.04)",
      },
      borderRadius: {
        arch: "9999px 9999px 1rem 1rem",
      },
      backgroundImage: {
        "nile-gradient": "linear-gradient(135deg, #04424A 0%, #087681 48%, #087F83 78%, #168B54 100%)",
        "gold-shimmer": "linear-gradient(135deg, #C9A66B 0%, #E6D2AE 50%, #C9A66B 100%)",
        "ivory-radial": "radial-gradient(circle at top right, #FFFDF9 0%, #F8F5ED 70%)",
      },
    },
  },
  plugins: [],
};

export default config;
