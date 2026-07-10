/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/data/**/*.{js,ts,tsx}',
  ],
  theme: {
    extend: {
      boxShadow: {
        'card':       '0 4px 16px 0 rgba(0, 0, 0, 0.30)',
        'card-hover': '0 8px 24px 0 rgba(0, 0, 0, 0.45)',
      },
      colors: {
        // Blue-derived color scheme anchored
        primary: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#1e293b',
          700: '#0f172a',
          800: '#0a1120',
          900: '#05080f',
        },
        secondary: {
          50: '#f5f5f5',
          100: '#e0e0e0',
          200: '#cccccc',
          300: '#b3b3b3',
          400: '#999999',
          500: '#808080',
          600: '#666666',
          700: '#4d4d4d',
          800: '#333333',
          900: '#1a1a1a',
        },
        accent: {
          blue: '#0e68d8',
          purple: '#842f95',
          lightBlue: '#d1f4ff',
          pointBlue: '#6BA4D9',
          pointBlueBg: '#E8F1FA',
          pointBlueHover: '#D6E6F5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Trebuchet MS', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}

