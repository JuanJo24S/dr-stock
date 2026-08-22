/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eefdfc',
          100: '#d3f8f5',
          200: '#a8f0ea',
          300: '#71e2da',
          400: '#3ccabf',
          500: '#1fada3',
          600: '#178a85',
          700: '#186f6c',
          800: '#195957',
          900: '#194a49',
          950: '#082c2c',
        },
        accent: {
          50: '#fdf3f8',
          100: '#fce8f3',
          200: '#fad0e7',
          300: '#f8a9d1',
          400: '#f274b0',
          500: '#e64890',
          600: '#d22972',
          700: '#b21a5a',
          800: '#93194c',
          900: '#7c1943',
        },
        // Paleta de estado reservada: nunca se usa como color decorativo ni de
        // serie. Siempre acompañada de ícono + etiqueta, nunca color solo.
        status: {
          good: '#0ca30c',
          warning: '#fab219',
          serious: '#ec835a',
          critical: '#d03b3b',
        },
      },
      boxShadow: {
        soft: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        card: '0 4px 16px rgba(15, 23, 42, 0.06)',
        popover: '0 12px 32px rgba(15, 23, 42, 0.18)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.15s ease-out',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
