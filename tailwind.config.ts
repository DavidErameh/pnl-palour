import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "var(--bg-base)",
        panel: "var(--bg-panel)",
        surface: "var(--bg-surface)",
        raised: "var(--bg-raised)",
        "dark-gray": "var(--bg-dark-gray)",
        "border-subtle": "var(--border-subtle)",
        "border-default": "var(--border-default)",
        "border-strong": "var(--border-strong)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-muted": "var(--text-muted)",
        "text-on-white": "var(--text-on-white)",
        profit: "var(--profit)",
        loss: "var(--loss)",
        warning: "var(--warning)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        control: "10px",
        "control-sm": "8px",
        card: "14px",
        stage: "20px",
      },
    },
  },
  plugins: [],
};

export default config;
