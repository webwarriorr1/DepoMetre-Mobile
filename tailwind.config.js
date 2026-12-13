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
          950: '#070b14',
          900: '#0d1424',
          850: '#11192c',
          800: '#162038'
        }
      }
    }
  },
  plugins: []
};
