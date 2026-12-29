/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hemp: {
          DEFAULT: '#FAFAFA',
          dark: '#F1F2F4',
          border: '#E4E4E7',
        },
        obsidian: {
          DEFAULT: '#0B0D0E',
          card: '#16191D',
          light: '#16191D',
          muted: '#262B32',
        },
        gold: {
          DEFAULT: '#D4AF37',
          light: '#DFBD69',
          dark: '#B8860B',
          antique: '#9A7209',
        },
        cad: {
          DEFAULT: '#D4AF37',
          dim: 'rgba(212, 175, 55, 0.14)',
          glow: 'rgba(212, 175, 55, 0.35)',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 10px 30px -8px rgba(212, 175, 55, 0.42)',
        cad: '0 0 0 1px rgba(212, 175, 55, 0.35), 0 12px 32px -8px rgba(212, 175, 55, 0.28)',
        paper: '0 20px 44px -18px rgba(11, 13, 14, 0.22)',
      },
    },
  },
  plugins: [],
};
