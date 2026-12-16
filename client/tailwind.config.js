/*
  TailwindCSS Configuration for Premium Finora Design System
  Based on design tokens defined in designTokens.css
*/

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class", "[data-theme='dark']"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Primary palette - from design tokens */
        deepNavy: "#0B1220",
        cardSurface: "#162238",
        electricBlue: "#5B8CFF",
        income: "#22C58B",
        expenses: "#F16C75",

        /* Background */
        bg: "#0B1220",
        bgLight: "#0f172a",
        bgLighter: "#1e293b",

        /* Surfaces */
        card: "#162238",
        cardLight: "#1e3a5f",
        cardLighter: "#2d3a50",

        /* On colors */
        onBg: "#f8fafc",
        onBgSubtle: "#cbd5e1",
        onCard: "#ffffff",
        onCardSubtle: "#a0aec0",

        /* Status colors */
        success: "#22c55e",
        warning: "#f59e0b",
        error: "#f87171",
        info: "#63b3ed",

        /* State backgrounds */
        stateSuccess: "rgba(34, 197, 94, 0.15)",
        stateWarning: "rgba(245, 158, 11, 0.15)",
        stateError: "rgba(248, 113, 113, 0.15)",
        stateInfo: "rgba(99, 179, 237, 0.15)",

        /* Borders */
        border: "#334155",
        borderLight: "#475569",
        borderLighter: "#64748b",

        /* UI elements */
        inputBg: "#1e293b",
        inputBorder: "#475569",
        inputFocus: "#5B8CFF",

        /* Muted */
        muted: "#64748b",
        mutedSoft: "#94a3b8",
      },
      borderRadius: {
        sm: "0.125rem",
        md: "0.375rem",
        lg: "0.5rem",
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
        md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
        lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
        xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        inner: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)",
      },
      transitionProperty: {
        none: "none",
        "all": "all",
      },
      transitionTimingFunction: {
        fast: "150ms ease",
        normal: "250ms ease",
        slow: "350ms ease",
        cubic: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};
