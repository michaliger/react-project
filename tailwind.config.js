/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // amber in this project means the site's browns
      colors: { amber: { 100: '#f5eedc', 300: '#f5d878', 400: '#f5d878', 500: '#8a6410', 600: '#8a6410', 700: '#755303', 800: '#5c4102' } },
    },
  },
  plugins: [],
};
