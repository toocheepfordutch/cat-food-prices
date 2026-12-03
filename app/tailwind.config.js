/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1d2b44",
        coral: "#cf442e",
        paper: "#fffdf9",
        cream: "#faf6ee",
        bark: "#59413c",
        slate: "#515f7a",
        olive: "#695f28",
        ribbon: "#f2e39f",
        index: "#d7e2ff",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "sans-serif"],
        display: ["Outfit", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 14px 28px -18px rgba(12, 16, 24, 0.55)",
      },
    },
  },
  plugins: [],
};
