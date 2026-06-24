import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Oxygen',
          'Ubuntu',
          'Cantarell',
          'Fira Sans',
          'Droid Sans',
          'Helvetica Neue',
          'sans-serif',
        ],
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.08)',
        card: '0 10px 30px rgba(15, 23, 42, 0.06)',
      },
      backgroundImage: {
        'soft-surface':
          'radial-gradient(circle at top left, rgba(37, 99, 235, 0.12), transparent 20%), radial-gradient(circle at bottom right, rgba(16, 185, 129, 0.08), transparent 16%)',
      },
      scale: {
        98: '0.98',
      },
    },
    colors: {
      primary: '#2563EB',
      'primary-dark': '#1E40AF',
      success: '#16A34A',
      warning: '#D97706',
      danger: '#DC2626',
      neutral: {
        50: '#F9FAFB',
        100: '#F3F4F6',
        200: '#E5E7EB',
        300: '#D1D5DB',
        400: '#9CA3AF',
        500: '#6B7280',
        600: '#4B5563',
        700: '#374151',
        800: '#1F2937',
        900: '#111827',
      },
      white: '#FFFFFF',
      black: '#000000',
      transparent: 'transparent',
    },
    fontSize: {
      h1: ['28px', { fontWeight: '700', lineHeight: '1.4' }],
      h2: ['22px', { fontWeight: '600', lineHeight: '1.5' }],
      body: ['15px', { fontWeight: '400', lineHeight: '1.6' }],
      caption: ['13px', { fontWeight: '400', lineHeight: '1.5' }],
    },
    spacing: {
      0: '0',
      1: '4px',
      2: '8px',
      3: '12px',
      4: '16px',
      5: '24px',
      6: '32px',
      7: '48px',
    },
    borderRadius: {
      card: '8px',
      button: '6px',
      input: '6px',
    },
    screens: {
      mobile: '375px',
      tablet: '768px',
      desktop: '1280px',
    },
  },
  plugins: [],
}
export default config
