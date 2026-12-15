import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#090A0D',
        charcoal: '#14161B',
        elevated: '#1D2028',
        borderDark: '#262B36',
        voltTeal: '#00D6C9',
        voltBlue: '#2563EB',
        acidLime: '#B6FF55',
        readerPaper: '#F4F2EA',
        brand: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A',
        },
        electric: {
          gold: '#F59E0B',
          mint: '#10B981',
          coral: '#F43F5E',
          indigo: '#6366F1',
        },
        paper: {
          light: '#FCFAF4',
          surface: '#F4F7F6',
          border: '#EAE5D9',
        },
        ink: {
          primary: '#0F172A',
          secondary: '#475569',
          muted: '#94A3B8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['Poppins', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'tactile-teal': '0 4px 0 0 #0F766E',
        'tactile-gold': '0 4px 0 0 #D97706',
        'tactile-dark': '0 4px 0 0 #0F172A',
        'page-lift': '4px 0 16px -2px rgba(0,0,0,0.06), 0 0 0 1px #EAE5D9',
      },
    },
  },
  plugins: [],
};
export default config;
