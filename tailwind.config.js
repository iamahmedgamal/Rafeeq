export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'IBM Plex Sans Arabic'", "'Cairo'", 'system-ui', 'sans-serif'],
        display: ["'Alexandria'", "'IBM Plex Sans Arabic'", "'Cairo'", 'sans-serif']
      },
      colors: {
        navy: '#123F46',
        teal: '#123F46',
        emerald: { DEFAULT: '#168B78', dark: '#116D5E' },
        mint: '#BDE5D9',
        cream: '#F7F8F4',
        softgray: '#E9EEE9',
        ink: '#263A3C',
        gold: '#B18A43',
        coral: '#D77E6D',
        edublue: '#6488B9',
        lavender: '#8175AD',
        sage: '#4F8C70'
      }
    }
  },
  plugins: []
}
