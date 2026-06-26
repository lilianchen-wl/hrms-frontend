/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#18A0A0',
          50: '#E6F7F7',
          100: '#B3E8E8',
          200: '#80D9D9',
          300: '#4DCACA',
          400: '#1ABBBB',
          500: '#18A0A0',
          600: '#148080',
          700: '#106060',
          800: '#0C4040',
          900: '#082020',
        },
        success: '#52C41A',
        warning: '#FAAD14',
        error: '#FF4D4F',
        bg: '#F5F7FA',
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
      },
    },
  },
  plugins: [],
  corePlugins: {
    preflight: false, // Disable Tailwind's reset to avoid conflicts with Naive UI
  },
}
