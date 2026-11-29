/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // The five-color identity.
        midnight: '#040512',
        plum: {
          DEFAULT: '#311C2E',
          50: '#F7F1F5',
          100: '#EDE1E9',
          200: '#D9C3D0',
          300: '#BE9DB1',
          400: '#9E758D',
          500: '#7F5670',
          600: '#6A3550',
          700: '#573047',
          800: '#412435',
          900: '#311C2E',
          950: '#1B0F19',
        },
        wine: {
          DEFAULT: '#6A354B',
          soft: '#F3E8EE',
          strong: '#54283B',
        },
        mutedred: {
          DEFAULT: '#923A3E',
          soft: '#F8E8E8',
          strong: '#762E32',
        },
        coral: {
          DEFAULT: '#D26861',
          50: '#FDF0EE',
          100: '#FADDD9',
          200: '#F3BEB8',
          300: '#EB9D95',
          400: '#E08279',
          500: '#D26861',
          600: '#C0564F',
          700: '#A04540',
          800: '#7F3734',
          900: '#5E2A28',
        },

        // Semantic tokens backed by CSS variables.
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        elevated: 'rgb(var(--elevated) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--line) / <alpha-value>)',
          strong: 'rgb(var(--line-strong) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground) / <alpha-value>)',
          strong: 'rgb(var(--primary-strong) / <alpha-value>)',
          soft: 'rgb(var(--primary-soft) / <alpha-value>)',
          50: '#FDF0EE',
          100: '#FADDD9',
          200: '#F3BEB8',
          300: '#EB9D95',
          400: '#E08279',
          500: '#D26861',
          600: '#C0564F',
          700: '#A04540',
          800: '#7F3734',
          900: '#5E2A28',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          foreground: 'rgb(var(--accent-foreground) / <alpha-value>)',
          soft: 'rgb(var(--accent-soft) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--success) / <alpha-value>)',
          soft: 'rgb(var(--success-soft) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--warning) / <alpha-value>)',
          soft: 'rgb(var(--warning-soft) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--danger) / <alpha-value>)',
          foreground: 'rgb(var(--danger-foreground) / <alpha-value>)',
          soft: 'rgb(var(--danger-soft) / <alpha-value>)',
        },
        sidebar: {
          DEFAULT: 'rgb(var(--sidebar) / <alpha-value>)',
          foreground: 'rgb(var(--sidebar-foreground) / <alpha-value>)',
          muted: 'rgb(var(--sidebar-muted) / <alpha-value>)',
          active: 'rgb(var(--sidebar-active) / <alpha-value>)',
        },
        ring: 'rgb(var(--ring) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(4 5 18 / 0.04), 0 8px 24px -12px rgb(4 5 18 / 0.12)',
        lift: '0 2px 4px rgb(4 5 18 / 0.05), 0 18px 40px -18px rgb(4 5 18 / 0.25)',
        sidebar: '8px 0 32px -24px rgb(4 5 18 / 0.6)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in-left': {
          from: { opacity: '0', transform: 'translateX(-16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
        'slide-up': 'slide-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 180ms ease-out both',
        'slide-in-left': 'slide-in-left 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}
