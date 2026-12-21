/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          950: '#07221B',
          900: '#0B3328',
          800: '#114536',
          700: '#185C48',
          600: '#21755C',
          500: '#2E9174',
          100: '#E2EFEA',
          50: '#F1F7F4',
        },
        ivory: {
          50: '#FDFCF9',
          100: '#F8F4EC',
          200: '#EFE8DA',
          300: '#E3D8C2',
          400: '#CDBA98',
        },
        gold: {
          700: '#8F6B24',
          600: '#AA802E',
          500: '#C49A45',
          400: '#D4B062',
          200: '#EEDCA9',
          100: '#F7EFE0',
        },
        ink: {
          900: '#15221E',
          700: '#354A43',
          500: '#5D7069',
          400: '#7B8D86',
        },
        temple: {
          vermilion: '#9E3D2F',
          sandal: '#B08968',
        },
      },
      fontFamily: {
        display: [
          '"Cormorant Garamond"',
          '"Noto Serif Tamil"',
          '"Noto Serif Telugu"',
          'Georgia',
          'serif',
        ],
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 8px 30px -12px rgba(7, 34, 27, 0.12)',
        'card-hover': '0 16px 40px -14px rgba(7, 34, 27, 0.18)',
        nav: '0 -6px 24px -10px rgba(7, 34, 27, 0.14)',
        gold: '0 8px 24px -8px rgba(196, 154, 69, 0.35)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.375rem',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmerGold: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.78', transform: 'scale(0.97)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'shimmer-gold': 'shimmerGold 2.6s linear infinite',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
