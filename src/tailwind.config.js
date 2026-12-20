/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './404.html',
    './*/index.html',
    './*/*/index.html',
    './*/*/*/index.html',
    './assets/js/**/*.js',
    './src/partials/**/*.html',
    './src/pages/**/*.html',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040814',
          900: '#050b1a',
          800: '#070f24',
          700: '#0d1936',
        },
        paper: {
          50: '#f8f7f3',
          100: '#f3f2ec',
          200: '#e9e8df',
        },
        limebrand: {
          DEFAULT: '#c8ee6d',
          hover: '#d8f58c',
          dark: '#2e4a1b',
        },
        ink: {
          DEFAULT: '#0f172a',
          muted: '#475569',
        },
      },
      fontFamily: {
        display: ['Manrope', 'DM Sans', 'sans-serif'],
        sans: ['DM Sans', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
