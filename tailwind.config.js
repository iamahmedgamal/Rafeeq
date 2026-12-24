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
        // slate, re-tinted to the brand's greenish grey at the same luminance tier per step
        // (designer review 2026-12-17): class names stay, the blue cast goes. Alpha form kept
        // so slate-200/70 and friends still work.
        slate: {
          50: 'rgb(246 249 247 / <alpha-value>)',   // was #F8FAFC
          100: 'rgb(239 244 242 / <alpha-value>)',  // was #F1F5F9
          200: 'rgb(223 233 230 / <alpha-value>)',  // was #E2E8F0
          300: 'rgb(196 214 210 / <alpha-value>)',  // was #CBD5E1
          400: 'rgb(143 168 172 / <alpha-value>)',  // was #94A3B8
          500: 'rgb(94 120 125 / <alpha-value>)',   // was #64748B
          600: 'rgb(64 86 91 / <alpha-value>)',     // was #475569
          700: 'rgb(46 68 73 / <alpha-value>)',     // was #334155
          800: 'rgb(24 43 48 / <alpha-value>)',     // was #1E293B
          900: 'rgb(11 28 32 / <alpha-value>)',     // was #0F172A
          950: 'rgb(4 16 20 / <alpha-value>)'       // was #020617
        },
        brand: v('brand'),          // actions, links, active states
        'brand-ink': v('brand-ink'),// brand as text on a brand tint, a shade darker so it clears AA
        nile: v('nile'),            // headings, primary dark surfaces
        paper: v('paper'),          // app background
        line: v('line'),            // hairline borders and dividers
        mint: v('mint'),            // soft accents
        'mint-wash': v('mint-wash'),// icon tiles, selected rows
        brass: v('brass'),          // Pro and rare highlights only
        'brass-deep': v('brass-deep'),
        'brand-deep': v('nile'),    // alias of nile: the dark fill of the dashboard's Pro grant button
        'brand-gold': v('brass'),   // alias of brass: its label colour (nile/brass is well above AA)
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
