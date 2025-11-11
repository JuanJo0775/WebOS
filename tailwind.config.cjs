/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: {
        monoConsole: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'monospace'
        ],
      },
      colors: {
        accent: {
          DEFAULT: '#7c3aed',
          light: '#a78bfa',
          dark: '#5b21b6'
        },
        glass: 'rgba(255, 255, 255, 0.06)',
        borderGlass: 'rgba(255, 255, 255, 0.08)',
      },
      boxShadow: {
        'window': '0 8px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};
