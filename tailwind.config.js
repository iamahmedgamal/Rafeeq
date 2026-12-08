// Rafeeq visual identity v2 — every brand color comes from a CSS variable (see src/index.css),
// so light/dark mode and the six app themes change the whole app from one place.
const v = name => `rgb(var(--c-${name}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Alexandria'", 'system-ui', 'sans-serif'],
        display: ["'Alexandria'", 'system-ui', 'sans-serif']
      },
      colors: {
        brand: v('brand'),          // actions, links, active states
        'brand-ink': v('brand-ink'),// brand as text on a brand tint, a shade darker so it clears AA
        nile: v('nile'),            // headings, primary dark surfaces
        paper: v('paper'),          // app background
        line: v('line'),            // hairline borders and dividers
        mint: v('mint'),            // soft accents
        'mint-wash': v('mint-wash'),// icon tiles, selected rows
        brass: v('brass'),          // Pro and rare highlights only
        'brass-deep': v('brass-deep'),
        night: v('night'),          // dark background
        'night-2': v('night-2'),    // dark surfaces
        'night-line': v('night-line'),
        ink: v('ink'),              // body text
        'brand-light': v('brand-light'), // brand text on dark backgrounds
        // legacy names kept so nothing breaks; they now follow the theme too
        navy: v('nile'),
        teal: v('nile'),
        emerald: { DEFAULT: v('brand'), dark: v('nile') },
        cream: v('paper'),
        softgray: v('line'),
        gold: v('brass-deep'),
        coral: '#B4553F',          // was #C8664F: white on it was 3.84:1, #B4553F gives 4.87:1
        edublue: '#5B7FB0',
        lavender: '#7A6EA8',
        sage: '#4F8C70'
      },
      borderRadius: { card: '18px', tile: '14px' }
    }
  },
  plugins: []
}
