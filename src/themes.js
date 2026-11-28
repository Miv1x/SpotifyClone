// Theme presets & customization options
export const THEMES = {
  'oled-black': {
    name: 'OLED Black',
    bg: '#000000', bg2: '#0a0a0a', bg3: '#141414', bg4: '#1f1f1f',
    surface: 'rgba(255,255,255,0.05)', surface2: 'rgba(255,255,255,0.09)',
    border: 'rgba(255,255,255,0.1)', text: '#ffffff', text2: '#b3b3b3', text3: '#666666',
  },
  'dark': {
    name: 'Dark',
    bg: '#0a0a12', bg2: '#12121f', bg3: '#1a1a2e', bg4: '#23234a',
    surface: 'rgba(255,255,255,0.04)', surface2: 'rgba(255,255,255,0.08)',
    border: 'rgba(255,255,255,0.08)', text: '#f5f5fa', text2: '#a8a8c0', text3: '#6a6a8a',
  },
  'midnight': {
    name: 'Midnight Blue',
    bg: '#050816', bg2: '#0a0f24', bg3: '#111833', bg4: '#1a2244',
    surface: 'rgba(100,140,255,0.06)', surface2: 'rgba(100,140,255,0.1)',
    border: 'rgba(100,140,255,0.12)', text: '#e8ecff', text2: '#9aa3cc', text3: '#5a6388',
  },
  'light': {
    name: 'Light',
    bg: '#f5f5fa', bg2: '#ffffff', bg3: '#ececf5', bg4: '#e0e0ee',
    surface: 'rgba(0,0,0,0.04)', surface2: 'rgba(0,0,0,0.08)',
    border: 'rgba(0,0,0,0.08)', text: '#1a1a2e', text2: '#4a4a6a', text3: '#8a8aaa',
  },
  'sepia': {
    name: 'Sepia',
    bg: '#1c1814', bg2: '#241f1a', bg3: '#2e2720', bg4: '#3a3228',
    surface: 'rgba(255,200,120,0.05)', surface2: 'rgba(255,200,120,0.09)',
    border: 'rgba(255,200,120,0.12)', text: '#f5e6d3', text2: '#c9b89a', text3: '#8a7a60',
  },
}

export const ACCENTS = {
  'violet': { name: 'Violet', color: '#7c5cff', glow: 'rgba(124,92,255,0.4)' },
  'emerald': { name: 'Emerald', color: '#1db954', glow: 'rgba(29,185,84,0.4)' },
  'rose': { name: 'Rose', color: '#ff5c8a', glow: 'rgba(255,92,138,0.4)' },
  'amber': { name: 'Amber', color: '#ffaa33', glow: 'rgba(255,170,51,0.4)' },
  'cyan': { name: 'Cyan', color: '#33ddff', glow: 'rgba(51,221,255,0.4)' },
  'crimson': { name: 'Crimson', color: '#e91429', glow: 'rgba(233,20,41,0.4)' },
}

export const FONTS = {
  'inter': { name: 'Inter', family: "'Inter', -apple-system, sans-serif", url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' },
  'roboto': { name: 'Roboto', family: "'Roboto', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap' },
  'poppins': { name: 'Poppins', family: "'Poppins', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap' },
  'system': { name: 'System', family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", url: null },
  'mono': { name: 'Monospace', family: "'JetBrains Mono', monospace", url: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap' },
}

export const FONT_SIZES = {
  'small': 13,
  'medium': 15,
  'large': 17,
  'xlarge': 19,
}
