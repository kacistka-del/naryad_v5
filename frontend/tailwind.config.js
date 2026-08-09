/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      // Токены из docs/DESIGN.md — "стол + бланк + чернила", не крем+терракота.
      colors: {
        desk: '#DCD4BC',
        paper: '#F6F2E7',
        ink: '#1E1C16',
        'ink-faint': '#6E6752',
        line: '#C7BFA4',
        'stamp-blue': '#1F3E66',
        'stamp-amber': '#8C5E17',
        'stamp-green': '#2B5D3A',
        'stamp-red': '#9B2A22',
      },
      fontFamily: {
        display: ['"PT Sans Narrow"', 'sans-serif'],
        body: ['"PT Sans"', 'sans-serif'],
        mono: ['"PT Mono"', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '2px',
        none: '0px',
      },
      keyframes: {
        stampdown: {
          '0%': { transform: 'scale(1.6) rotate(-4deg)', opacity: '0' },
          '60%': { transform: 'scale(0.94) rotate(-4deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-4deg)', opacity: '1' },
        },
      },
      animation: {
        stampdown: 'stampdown 220ms ease-out',
      },
    },
  },
  plugins: [],
};
