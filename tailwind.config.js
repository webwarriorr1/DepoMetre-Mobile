/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,html,css}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif']
      },
      colors: {
        cockpit: {
          950: '#121417',
          900: '#1A1D22',
          850: '#22262D',
          800: '#2B3039'
        },
        slate: {
          50: '#F4F6F8',
          100: '#ECF0F5',
          200: '#DAE2EC',
          300: '#C3CEDD',
          400: '#7C8798',
          500: '#5A6577',
          600: '#424D5E',
          700: '#313B4A',
          800: '#1F2937',
          900: '#111827',
          950: '#0B1017'
        },
        emerald: {
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10966B',
          600: '#0B7A56',
          700: '#086043'
        },
        teal: {
          500: '#0F9470',
          600: '#0B7659'
        },
        amber: {
          300: '#FCD34D',
          400: '#F59E0B',
          500: '#D97706',
          600: '#B45309',
          700: '#92400E'
        },
        sky: {
          400: '#38BDF8',
          500: '#0284C7',
          600: '#0369A1'
        },
        rose: {
          400: '#F87171',
          500: '#DC3545',
          600: '#B91C1C'
        }
      }
    }
  },
  plugins: []
};
