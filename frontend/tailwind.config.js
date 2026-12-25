/** Design tokens for PawLens: deep navy surfaces, warm cream paper, one amber accent, a sage for "good" states. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0B1322', 900: '#111B30', 800: '#182642', 700: '#243553', 600: '#3B4C6C', 500: '#5B6B8A' },
        cream: { 50: '#FCFAF5', 100: '#F6F1E6', 200: '#ECE4D3', 300: '#DDD2BB' },
        amber: { 300: '#F4C676', 400: '#EDAE49', 500: '#E39A2D', 600: '#C27D14' },
        sage: { 100: '#E4EEE6', 500: '#5F8D6C', 600: '#4B7557' },
        mist: { 400: '#9AA3B2', 500: '#6E788A', 600: '#555F70' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Vazirmatn"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Hanken Grotesk"', '"Vazirmatn"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(11,19,34,.06), 0 8px 24px -12px rgba(11,19,34,.18)',
        lift: '0 2px 4px rgba(11,19,34,.08), 0 18px 40px -16px rgba(11,19,34,.28)',
      },
      borderRadius: { xl2: '1.25rem' },
      keyframes: {
        marquee: { to: { transform: 'translateX(-50%)' } },
        marqueeRtl: { to: { transform: 'translateX(50%)' } },
        marqueeRev: { from: { transform: 'translateX(-50%)' }, to: { transform: 'translateX(0)' } },
        marqueeRevRtl: { from: { transform: 'translateX(50%)' }, to: { transform: 'translateX(0)' } },
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-14px)' } },
        fadeUp: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        marquee: 'marquee 90s linear infinite',
        'marquee-rtl': 'marqueeRtl 90s linear infinite',
        'marquee-rev': 'marqueeRev 110s linear infinite',
        'marquee-rev-rtl': 'marqueeRevRtl 110s linear infinite',
        float: 'float 7s ease-in-out infinite',
        'fade-up': 'fadeUp .5s ease-out both',
      },
    },
  },
  plugins: [],
}
