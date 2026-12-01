/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // SPIDER-SENSE dark theme palette
        'spider-bg': '#0a0a0f',
        'spider-surface': '#12121a',
        'spider-surface-2': '#1a1a24',
        'spider-surface-3': '#22222e',
        'spider-border': '#2a2a3a',
        'spider-border-light': '#3a3a4a',
        'spider-crimson': '#c41e3a',
        'spider-crimson-dim': '#8b1530',
        'spider-orange': '#ff8c00',
        'spider-orange-dim': '#cc7000',
        'spider-text': '#e8e8f0',
        'spider-text-dim': '#a0a0b0',
        'spider-text-muted': '#6a6a7a',
        'spider-success': '#00c853',
        'spider-warning': '#ff8c00',
        'spider-error': '#ff3d3d',
        'spider-info': '#4a9eff',
      },
      fontFamily: {
        'mono': ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
        'sans': ['"Inter"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan': 'scan 4s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'ticker': 'ticker 30s linear infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(196, 30, 58, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(196, 30, 58, 0.6)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
}
