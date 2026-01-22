/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["\"Space Grotesk\"", "ui-sans-serif", "system-ui"],
        serif: ["\"Fraunces\"", "ui-serif", "Georgia"]
      },
      colors: {
        canvas: "#f5f1e8",
        paper: "#fcfaf5",
        ink: "#2a2621",
        muted: "#6b6258",
        accent: "#2c6e49",
        accentSoft: "#d8eadb",
        line: "#e3dbcf"
      }
    }
  },
  plugins: [require("tailwindcss-animate")]
};
