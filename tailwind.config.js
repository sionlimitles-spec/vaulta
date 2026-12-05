/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#E2E8F0',
        ink: '#1E293B',
        muted: '#475569',
        accent: '#4F46E5',
        'accent-strong': '#4338CA',
        danger: '#B91C1C',
      },
      boxShadow: {
        neumorphic: '8px 8px 16px #c8ccd4, -8px -8px 16px #ffffff',
        'neumorphic-inset': 'inset 8px 8px 16px #c8ccd4, inset -8px -8px 16px #ffffff',
        // Versi kecil dipakai pada kontrol 44px, karena bayangan 8px menenggelamkan ikon.
        'neumorphic-sm': '4px 4px 8px #c8ccd4, -4px -4px 8px #ffffff',
        'neumorphic-inset-sm': 'inset 4px 4px 8px #c8ccd4, inset -4px -4px 8px #ffffff',
      },
      fontFamily: {
        display: ['"Sora Variable"', 'Sora', 'system-ui', 'sans-serif'],
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '1.75rem',
      },
    },
  },
  plugins: [],
}
