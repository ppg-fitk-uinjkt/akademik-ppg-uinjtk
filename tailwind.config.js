/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ppg: {
          blue: '#2563eb',
          blueDark: '#1e40af',
          sidebar: '#2560e6',
          emerald: '#10b981',
          emeraldDark: '#059669',
          cyan: '#00a8cc',
          orange: '#ff8c00',
        },
      },
      maxWidth: {
        shell: '1440px',
      },
    },
  },
  plugins: [],
};
