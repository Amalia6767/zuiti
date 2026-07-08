/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        void: '#050505',
        electric: {
          400: '#60a5fa',
          500: '#2563EB',
          600: '#1d4ed8',
        },
        signal: '#F59E0B',
        glass: {
          border: 'rgba(255,255,255,0.08)',
          bg: 'rgba(255,255,255,0.03)',
          card: 'rgba(255,255,255,0.05)',
        },
        slate: {
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
        },
      },
      backdropBlur: {
        glass: '20px',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
