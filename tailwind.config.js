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
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'Roboto',
          'Inter',
          'sans-serif'
        ]
      },
      colors: {
        cockpit: {
          950: '#101113',
          900: '#191B1E',
          850: '#222428',
          800: '#2B2E33'
        },
        slate: {
          50: '#F6F7F8',
          100: '#ECEEF1',
          200: '#E2E4E8',
          300: '#C8CDD4',
          400: '#8A909A',
          500: '#646A73',
          600: '#494E56',
          700: '#353940',
          800: '#222428',
          900: '#141619',
          950: '#101113'
        },
        emerald: {
          300: '#82C7BC',
          400: '#4FA99C',
          500: '#2F7D72',
          600: '#266960',
          700: '#1F564F'
        },
        teal: {
          400: '#4FA99C',
          500: '#2F7D72',
          600: '#266960'
        },
        amber: {
          300: '#E3BE85',
          400: '#D5A35C',
          500: '#B8843B',
          600: '#9A6B29',
          700: '#7C541E'
        },
        sky: {
          400: '#7EA5C4',
          500: '#4A789C',
          600: '#3A6282'
        },
        rose: {
          400: '#D66B6B',
          500: '#C25454',
          600: '#A14040'
        }
      }
    }
  },
  plugins: []
};
