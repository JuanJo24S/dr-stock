/** @type {import('tailwindcss').Config} */

/** Lee un token de color de `styles.css` respetando los modificadores de opacidad (`bg-fg/50`). */
const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./src/**/*.{html,ts}'],
  future: {
    // En pantallas táctiles el hover se queda "pegado" tras tocar: solo se
    // aplica donde de verdad hay puntero.
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Escala de marca (teal). DEFAULT es brand-700: blanco sobre él da 5.95:1.
        brand: {
          DEFAULT: '#186f6c',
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
        // Neutros con el mismo matiz de la marca (177°, 10 % de saturación).
        bg: token('bg'),
        surface: {
          DEFAULT: token('surface'),
          2: token('surface-2'),
        },
        divider: token('divider'),
        control: token('control'),
        fg: {
          DEFAULT: token('fg'),
          secondary: token('fg-secondary'),
          muted: token('fg-muted'),
        },
        // Estados: tono de texto (≥ 4.5:1 sobre su tinte) + tinte de fondo.
        success: { DEFAULT: token('success'), tint: token('success-tint') },
        warning: { DEFAULT: token('warning'), fill: token('warning-fill'), tint: token('warning-tint') },
        danger: { DEFAULT: token('danger'), strong: token('danger-strong'), tint: token('danger-tint') },
      },
      borderRadius: {
        control: '0.5rem',
        card: '0.75rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(23 28 28 / 0.06)',
        card: '0 1px 3px rgb(23 28 28 / 0.08)',
        popover: '0 12px 32px rgb(23 28 28 / 0.18)',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(.2, 0, 0, 1)',
        enter: 'cubic-bezier(.05, .7, .1, 1)',
        exit: 'cubic-bezier(.3, 0, .8, .15)',
      },
      transitionDuration: {
        short: '150ms',
        medium: '250ms',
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
        'sheet-in': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        // El esqueleto late unas pocas veces y se queda quieto: un pulso
        // infinito distrae y, si la carga tarda, ya avisa el mensaje de demora.
        skeleton: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
      animation: {
        'fade-in': 'fade-in 150ms cubic-bezier(.05, .7, .1, 1)',
        'scale-in': 'scale-in 250ms cubic-bezier(.05, .7, .1, 1)',
        'sheet-in': 'sheet-in 250ms cubic-bezier(.05, .7, .1, 1)',
        skeleton: 'skeleton 1.6s ease-in-out 3',
      },
    },
  },
  plugins: [],
};
