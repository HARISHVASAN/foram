// Note: In this v0 preview (Tailwind v4), config lives in CSS tokens. This file is provided to match deliverables.
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Keep palette lean: neutrals + 1 primary + 1 accent
        // Primary neon: cyan, Accent: lime
        background: "#0b0f14",
        foreground: "#e5e7eb",
      },
      borderColor: {
        DEFAULT: "rgba(63,63,70,0.6)", // zinc-700/60
      },
    },
  },
  plugins: [],
}
