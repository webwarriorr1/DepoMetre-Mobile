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
          50: '#F6F5F1',
          100: '#ECEAE3',
          200: '#DDDAD1',
          300: '#C8C4B9',
          400: '#8E939C',
          500: '#676C75',
          600: '#4F545D',
          700: '#3A3F47',
          800: '#272B31',
          900: '#191C20',
          950: '#101215'
        },
        emerald: {
          300: '#6EE7B7',
          400: '#34D096',
          500: '#267D62',
          600: '#1E644E',
          700: '#174E3D'
        },
        teal: {
          500: '#267D62',
          600: '#1D624C'
        },
        amber: {
          300: '#E5B567',
          400: '#D99B43',
          500: '#C4842D',
          600: '#A1691F',
          700: '#805216'
        },
        sky: {
          400: '#5E98BC',
          500: '#3D7A9E',
          600: '#2E6180'
        },
        rose: {
          400: '#D46E6E',
          500: '#BF5050',
          600: '#9E3C3C'
        }
      }
    }
  },
  plugins: []
};
