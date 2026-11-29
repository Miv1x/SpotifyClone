export const THEMES = {
  'oled-black': { name: 'OLED Black', bg: '#000000', bg2: '#0a0a0a', bg3: '#141414', bg4: '#1f1f1f', surface: 'rgba(255,255,255,0.05)', surface2: 'rgba(255,255,255,0.09)', border: 'rgba(255,255,255,0.1)', text: '#ffffff', text2: '#b3b3b3', text3: '#666666' },
  'dark': { name: 'Oryn Dark', bg: '#1a1a1e', bg2: '#242428', bg3: '#2e2e32', bg4: '#38383c', surface: 'rgba(255,255,255,0.05)', surface2: 'rgba(255,255,255,0.09)', border: 'rgba(255,255,255,0.08)', text: '#f0f0f2', text2: '#a0a0a8', text3: '#606068' },
  'midnight': { name: 'Midnight Blue', bg: '#050816', bg2: '#0a0f24', bg3: '#111833', bg4: '#1a2244', surface: 'rgba(100,140,255,0.06)', surface2: 'rgba(100,140,255,0.1)', border: 'rgba(100,140,255,0.12)', text: '#e8ecff', text2: '#9aa3cc', text3: '#5a6388' },
  'light': { name: 'Light', bg: '#f5f5fa', bg2: '#ffffff', bg3: '#ececf5', bg4: '#e0e0ee', surface: 'rgba(0,0,0,0.04)', surface2: 'rgba(0,0,0,0.08)', border: 'rgba(0,0,0,0.08)', text: '#1a1a2e', text2: '#4a4a6a', text3: '#8a8aaa' },
  'sepia': { name: 'Sepia', bg: '#1c1814', bg2: '#241f1a', bg3: '#2e2720', bg4: '#3a3228', surface: 'rgba(255,200,120,0.05)', surface2: 'rgba(255,200,120,0.09)', border: 'rgba(255,200,120,0.12)', text: '#f5e6d3', text2: '#c9b89a', text3: '#8a7a60' },
  'forest': { name: 'Forest', bg: '#09140f', bg2: '#0d1d15', bg3: '#14291e', bg4: '#1d3828', surface: 'rgba(120,220,160,0.06)', surface2: 'rgba(120,220,160,0.11)', border: 'rgba(120,220,160,0.13)', text: '#edf8f1', text2: '#a9c5b4', text3: '#718d7a' },
  'ocean': { name: 'Ocean', bg: '#06131a', bg2: '#0a1d26', bg3: '#10303a', bg4: '#17434d', surface: 'rgba(80,210,220,0.06)', surface2: 'rgba(80,210,220,0.11)', border: 'rgba(80,210,220,0.14)', text: '#ecfbfd', text2: '#abd4d9', text3: '#739aa0' },
  'sunset': { name: 'Sunset', bg: '#170d18', bg2: '#261224', bg3: '#39172d', bg4: '#4d2037', surface: 'rgba(255,150,120,0.06)', surface2: 'rgba(255,150,120,0.11)', border: 'rgba(255,150,120,0.14)', text: '#fff0e9', text2: '#dcb2a5', text3: '#9c746b' },
  'lavender': { name: 'Lavender', bg: '#110d1c', bg2: '#191327', bg3: '#251b38', bg4: '#30264a', surface: 'rgba(190,160,255,0.06)', surface2: 'rgba(190,160,255,0.11)', border: 'rgba(190,160,255,0.14)', text: '#f4efff', text2: '#bdb0d8', text3: '#897ba6' },
  'rose': { name: 'Rose', bg: '#1a0d12', bg2: '#28131a', bg3: '#381b25', bg4: '#492330', surface: 'rgba(255,150,180,0.06)', surface2: 'rgba(255,150,180,0.11)', border: 'rgba(255,150,180,0.14)', text: '#fff0f4', text2: '#d8aeb9', text3: '#9e7781' },
  'nord': { name: 'Nord', bg: '#1a2028', bg2: '#202831', bg3: '#2b3440', bg4: '#364252', surface: 'rgba(216,222,233,0.05)', surface2: 'rgba(216,222,233,0.09)', border: 'rgba(216,222,233,0.10)', text: '#eceff4', text2: '#bac4d1', text3: '#8995a5' },
  'coffee': { name: 'Coffee', bg: '#17120f', bg2: '#211915', bg3: '#30241f', bg4: '#403028', surface: 'rgba(220,185,145,0.06)', surface2: 'rgba(220,185,145,0.11)', border: 'rgba(220,185,145,0.14)', text: '#f7eee5', text2: '#cbbba9', text3: '#948276' },
  'cloud': { name: 'Cloud', bg: '#edf1f7', bg2: '#f8fafc', bg3: '#dde5ef', bg4: '#ccd7e5', surface: 'rgba(55,90,130,0.05)', surface2: 'rgba(55,90,130,0.09)', border: 'rgba(55,90,130,0.10)', text: '#172033', text2: '#4d5b70', text3: '#7a8595' },
  'mint': { name: 'Mint', bg: '#ecf5f1', bg2: '#f7fbf9', bg3: '#dceae3', bg4: '#cadfd5', surface: 'rgba(25,110,75,0.05)', surface2: 'rgba(25,110,75,0.09)', border: 'rgba(25,110,75,0.11)', text: '#153329', text2: '#48695d', text3: '#788f86' },
  'paper': { name: 'Paper', bg: '#f2efe7', bg2: '#faf8f2', bg3: '#e7e1d4', bg4: '#dad1be', surface: 'rgba(95,75,45,0.05)', surface2: 'rgba(95,75,45,0.09)', border: 'rgba(95,75,45,0.11)', text: '#30291f', text2: '#665a49', text3: '#918573' },
  'dracula': { name: 'Dracula', bg: '#282a36', bg2: '#343746', bg3: '#44475a', bg4: '#55586b', surface: 'rgba(189,147,249,0.06)', surface2: 'rgba(189,147,249,0.11)', border: 'rgba(189,147,249,0.14)', text: '#f8f8f2', text2: '#bfbfbf', text3: '#6272a4' },
  'monokai': { name: 'Monokai', bg: '#272822', bg2: '#2f302a', bg3: '#3e3d32', bg4: '#49483e', surface: 'rgba(249,38,114,0.06)', surface2: 'rgba(249,38,114,0.11)', border: 'rgba(249,38,114,0.14)', text: '#f8f8f2', text2: '#cfcfc2', text3: '#75715e' },
  'solarized-dark': { name: 'Solarized Dark', bg: '#002b36', bg2: '#073642', bg3: '#0a4050', bg4: '#125060', surface: 'rgba(131,148,150,0.06)', surface2: 'rgba(131,148,150,0.11)', border: 'rgba(131,148,150,0.14)', text: '#839496', text2: '#657b83', text3: '#586e75' },
  'solarized-light': { name: 'Solarized Light', bg: '#fdf6e3', bg2: '#eee8d5', bg3: '#e4dcc7', bg4: '#d9cfb3', surface: 'rgba(101,123,131,0.06)', surface2: 'rgba(101,123,131,0.11)', border: 'rgba(101,123,131,0.14)', text: '#657b83', text2: '#839496', text3: '#93a1a1' },
  'gruvbox': { name: 'Gruvbox', bg: '#282828', bg2: '#32302f', bg3: '#3c3836', bg4: '#504945', surface: 'rgba(250,189,47,0.06)', surface2: 'rgba(250,189,47,0.11)', border: 'rgba(250,189,47,0.14)', text: '#ebdbb2', text2: '#bdae93', text3: '#928374' },
  'catppuccin': { name: 'Catppuccin', bg: '#1e1e2e', bg2: '#181825', bg3: '#313244', bg4: '#45475a', surface: 'rgba(205,214,244,0.06)', surface2: 'rgba(205,214,244,0.11)', border: 'rgba(205,214,244,0.14)', text: '#cdd6f4', text2: '#bac2de', text3: '#a6adc8' },
  'tokyo-night': { name: 'Tokyo Night', bg: '#1a1b26', bg2: '#16161e', bg3: '#24283b', bg4: '#2f3349', surface: 'rgba(122,162,247,0.06)', surface2: 'rgba(122,162,247,0.11)', border: 'rgba(122,162,247,0.14)', text: '#c0caf5', text2: '#a9b1d6', text3: '#787c99' },
  'one-dark': { name: 'One Dark', bg: '#282c34', bg2: '#21252b', bg3: '#2c313c', bg4: '#353a45', surface: 'rgba(97,175,239,0.06)', surface2: 'rgba(97,175,239,0.11)', border: 'rgba(97,175,239,0.14)', text: '#abb2bf', text2: '#828997', text3: '#5c6370' },
}

export const ACCENTS = {
  'violet': { name: 'Violet', color: '#7c5cff', glow: 'rgba(124,92,255,0.15)' },
  'emerald': { name: 'Emerald', color: '#1db954', glow: 'rgba(29,185,84,0.15)' },
  'rose': { name: 'Rose', color: '#ff5c8a', glow: 'rgba(255,92,138,0.15)' },
  'amber': { name: 'Amber', color: '#d4a574', glow: 'rgba(212,165,116,0.15)' },
  'cyan': { name: 'Cyan', color: '#33ddff', glow: 'rgba(51,221,255,0.15)' },
  'crimson': { name: 'Crimson', color: '#e91429', glow: 'rgba(233,20,41,0.15)' },
  'gold': { name: 'Gold', color: '#ffd700', glow: 'rgba(255,215,0,0.15)' },
  'pink': { name: 'Pink', color: '#ff69b4', glow: 'rgba(255,105,180,0.15)' },
  'teal': { name: 'Teal', color: '#20c997', glow: 'rgba(32,201,151,0.15)' },
  'orange': { name: 'Orange', color: '#ff8c00', glow: 'rgba(255,140,0,0.15)' },
}

export const FONTS = {
  'inter': { name: 'Inter', family: "'Inter', -apple-system, sans-serif", url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' },
  'roboto': { name: 'Roboto', family: "'Roboto', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap' },
  'poppins': { name: 'Poppins', family: "'Poppins', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap' },
  'system': { name: 'System', family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", url: null },
  'mono': { name: 'Monospace', family: "'JetBrains Mono', monospace", url: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap' },
  'playfair': { name: 'Playfair', family: "'Playfair Display', serif", url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap' },
  'montserrat': { name: 'Montserrat', family: "'Montserrat', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap' },
  'lato': { name: 'Lato', family: "'Lato', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap' },
  'oswald': { name: 'Oswald', family: "'Oswald', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&display=swap' },
  'raleway': { name: 'Raleway', family: "'Raleway', sans-serif", url: 'https://fonts.googleapis.com/css2?family=Raleway:wght@400;500;600;700&display=swap' },
}

export const FONT_SIZES = {
  'small': 13,
  'medium': 15,
  'large': 17,
  'xlarge': 19,
}
