import type { Config } from 'tailwindcss'
// Design tokens lifted from the approved mockup (Obsidian + Crimson) and Griflan reference (serif display).
export default <Partial<Config>>{
  content: [],
  theme: {
    extend: {
      colors: {
        obsidian: { 950: '#100E0E', 900: '#181616', 800: '#211E1E', 700: '#2B2727' },
        crimson: { 400: '#FF4D55', 500: '#F0202B', 600: '#E10613', 700: '#B80510' },
        alabaster: '#FFFDDB',
        techgray: '#9A9AA2',
        wire: '#3F3F46'
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace']
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        'marquee-fast': 'marquee 28s linear infinite'
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(-50%)' } }
      }
    }
  }
}
