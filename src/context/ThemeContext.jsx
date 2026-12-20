import { createContext, useContext, useState, useCallback, useEffect } from 'react';

// One calm dark mode for all themes: soft greys (no tint), soft white text, muted status colors
const NEUTRAL_DARK = {
  bg: '#0a0a0a', bg2: '#141414', bg3: '#1c1c1c', bg4: '#252525', bg5: '#383838',
  glass: 'rgba(255,255,255,0.02)', glass2: 'rgba(255,255,255,0.04)',
  border: 'rgba(255,255,255,0.08)', border2: 'rgba(255,255,255,0.15)', border3: 'rgba(255,255,255,0.13)',
  line: 'rgba(255,255,255,0.065)', line2: 'rgba(255,255,255,0.04)', surface: '#141414',
  text: '#d9d9d9', text2: '#a6a6a6', text3: '#858585',
  green: '#93c4a0', blue: '#9fb8d8', amber: '#d9b382', red: '#e6908f', purple: '#b6a7d0', onRed: '#2a1212',
  shadow: '0 2px 10px rgba(0,0,0,0.6)', shadowLg: '0 10px 32px rgba(0,0,0,0.75)',
  navbarBg: '#0f0f0f', titlebarBg: '#0f0f0f',
  statCardBg: '#141414', statCardBorder: 'rgba(255,255,255,0.075)',
  cardBg: '#141414', cardBorder: 'rgba(255,255,255,0.075)',
};

const COLOR_THEMES = {
  // Swan: soft rose and baby pink (Soft Blush #FFDBDA, Old Rose #DB7F8E, baby pink #e8a0b4).
  // Button colors are deepened so white text stays readable.
  swan: {
    label: 'Swan', swatch: '#e48aa2',
    accent: '#b84a6b', accent2: '#d4607a', accent3: '#e8a0b4',
    accentRgb: '184,74,107', accentDark: '#5e3a47',
    gold: '#b84a6b', goldSoft: 'rgba(228,138,162,0.16)', goldOnDark: '#FFDBDA',
    green: '#557a5d', blue: '#5f717e', amber: '#946640', red: '#b8475a', purple: '#7f5f7b',
    dark: {
      // Neutral grey dark mode (same for every theme, like Material #121212 / Figma #1E1E1E):
      // cards are lighter greys, not colored; the theme color is only a soft accent.
      accent: '#e7a6b6', accent2: '#efbfcb', accent3: '#f7dde4',
      accentRgb: '231,166,182', accentDark: '#1d181a', accentDeep: '#5c3c47', onAccent: '#2b1a1f',
      gold: '#efbfcb', goldSoft: 'rgba(231,166,182,0.12)',
      ...NEUTRAL_DARK,
    },
    light: {
      bg: '#fdf5f7', bg2: '#f9eaef', bg3: '#f4dfe6', bg4: '#ead0da', bg5: '#dcbfcb',
      glass: 'rgba(228,138,162,0.03)', glass2: 'rgba(228,138,162,0.06)',
      border: 'rgba(110,70,85,0.12)', border2: 'rgba(228,138,162,0.42)', border3: 'rgba(110,70,85,0.18)',
      line: 'rgba(110,70,85,0.10)', line2: 'rgba(110,70,85,0.06)', surface: '#fffafb',
      text: '#3d2831', text2: '#664955', text3: '#6e5360',
      shadow: '0 2px 8px rgba(110,70,85,0.08)', shadowLg: '0 8px 32px rgba(110,70,85,0.12)',
      navbarBg: '#fffafb', titlebarBg: '#fffafb',
      statCardBg: '#fffafb', statCardBorder: 'rgba(228,138,162,0.24)',
      cardBg: '#fffafb', cardBorder: 'rgba(228,138,162,0.24)',
    },
  },
  // Sage: calm green-grey, for anyone
  sage: {
    label: 'Sage', swatch: '#7d9c86',
    accent: '#4f6f5c', accent2: '#6b8b76', accent3: '#a7bfae',
    accentRgb: '79,111,92', accentDark: '#33453a',
    gold: '#4f6f5c', goldSoft: 'rgba(107,139,118,0.15)', goldOnDark: '#e2efe5',
    green: '#4b7554', blue: '#56707f', amber: '#8c6833', red: '#a94f4a', purple: '#6f6180',
    dark: {
      // Neutral grey dark mode (same for every theme, like Material #121212 / Figma #1E1E1E):
      // cards are lighter greys, not colored; the theme color is only a soft accent.
      accent: '#a7c4b0', accent2: '#bfd4c6', accent3: '#dce8e0',
      accentRgb: '167,196,176', accentDark: '#171b19', accentDeep: '#3b5245', onAccent: '#17211b',
      gold: '#bfd4c6', goldSoft: 'rgba(167,196,176,0.12)',
      ...NEUTRAL_DARK,
    },
    light: {
      bg: '#f4f6f2', bg2: '#ecf0e9', bg3: '#e2e8de', bg4: '#d4ddd0', bg5: '#bfcbbb',
      glass: 'rgba(79,111,92,0.02)', glass2: 'rgba(79,111,92,0.05)',
      border: 'rgba(45,60,50,0.12)', border2: 'rgba(107,139,118,0.40)', border3: 'rgba(45,60,50,0.18)',
      line: 'rgba(45,60,50,0.10)', line2: 'rgba(45,60,50,0.06)', surface: '#fcfdfb',
      text: '#25302a', text2: '#4c5a51', text3: '#56635a',
      shadow: '0 2px 8px rgba(45,60,50,0.07)', shadowLg: '0 8px 32px rgba(45,60,50,0.11)',
      navbarBg: '#fcfdfb', titlebarBg: '#fcfdfb',
      statCardBg: '#fcfdfb', statCardBorder: 'rgba(107,139,118,0.22)',
      cardBg: '#fcfdfb', cardBorder: 'rgba(107,139,118,0.22)',
    },
  },
  // Classic: clean neutral grey with a quiet blue, a normal light and dark look
  classic: {
    label: 'Classic', swatch: '#5677a8',
    accent: '#3b5b8c', accent2: '#5677a8', accent3: '#9db3d4',
    accentRgb: '59,91,140', accentDark: '#26354d',
    gold: '#3b5b8c', goldSoft: 'rgba(86,119,168,0.14)', goldOnDark: '#dbe6f7',
    green: '#3c7350', blue: '#3d67a3', amber: '#8c6424', red: '#b24a47', purple: '#665a96',
    dark: {
      // Neutral grey dark mode (same for every theme, like Material #121212 / Figma #1E1E1E):
      // cards are lighter greys, not colored; the theme color is only a soft accent.
      accent: '#a5bde2', accent2: '#bccdea', accent3: '#dce5f4',
      accentRgb: '165,189,226', accentDark: '#171a1e', accentDeep: '#35496a', onAccent: '#141c2a',
      gold: '#bccdea', goldSoft: 'rgba(165,189,226,0.12)',
      ...NEUTRAL_DARK,
    },
    light: {
      bg: '#f5f6f8', bg2: '#edeff3', bg3: '#e3e6eb', bg4: '#d6dae1', bg5: '#c2c8d1',
      glass: 'rgba(30,40,60,0.02)', glass2: 'rgba(30,40,60,0.04)',
      border: 'rgba(30,40,60,0.11)', border2: 'rgba(86,119,168,0.35)', border3: 'rgba(30,40,60,0.17)',
      line: 'rgba(30,40,60,0.09)', line2: 'rgba(30,40,60,0.055)', surface: '#ffffff',
      text: '#1c2230', text2: '#495263', text3: '#555d6c',
      shadow: '0 2px 8px rgba(20,30,50,0.07)', shadowLg: '0 8px 32px rgba(20,30,50,0.11)',
      navbarBg: '#ffffff', titlebarBg: '#ffffff',
      statCardBg: '#ffffff', statCardBorder: 'rgba(30,40,60,0.10)',
      cardBg: '#ffffff', cardBorder: 'rgba(30,40,60,0.10)',
    },
  },
};

// Older Swan versions had five themes
const OLD_THEMES = { pink: 'swan', maroon: 'swan', blue: 'classic', noir: 'classic' };
function savedColorTheme() {
  const saved = localStorage.getItem('colorTheme') || 'swan';
  const name = OLD_THEMES[saved] || (COLOR_THEMES[saved] ? saved : 'swan');
  if (name !== saved) localStorage.setItem('colorTheme', name);
  return name;
}

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => localStorage.getItem('theme') || 'light');
  const [colorTheme, setColorTheme] = useState(savedColorTheme);

  const isDark = mode !== 'light';
  const baseCt = COLOR_THEMES[colorTheme] || COLOR_THEMES.swan;
  const palette = isDark ? baseCt.dark : baseCt.light;
  // A mode palette may override accent/gold colors (used by the Swan theme)
  const ct = {
    ...baseCt,
    ...Object.fromEntries(['gold', 'goldSoft', 'green', 'blue', 'amber', 'red', 'purple']
      .map(k => [k, palette[k] || baseCt[k]])),
  };

  const accent = palette.accent || ct.accent, accent2 = palette.accent2 || ct.accent2,
      accent3 = palette.accent3 || ct.accent3,
      accentRgb = palette.accentRgb || ct.accentRgb, accentDark = palette.accentDark || ct.accentDark;

  const applyTheme = useCallback(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.setAttribute('data-color', colorTheme);
    document.body.className = isDark ? '' : 'light';

    const vars = {
      '--accent': accent, '--accent2': accent2, '--accent3': accent3,
      '--accent-glow': `rgba(${accentRgb},0.22)`,
      '--accent-soft': `rgba(${accentRgb},0.08)`,
      '--accent-ghost': `rgba(${accentRgb},0.06)`,
      '--accent-dark': accentDark,
      // deeper accent for big colored cards with white text; text color on accent buttons
      '--accent-deep': palette.accentDeep || accent,
      '--on-accent': palette.onAccent || '#ffffff',
      '--on-red': palette.onRed || '#ffffff',
      '--on-green': isDark ? '#10180f' : '#ffffff',
      '--gold': ct.gold, '--gold-soft': ct.goldSoft,
      // light text placed on the dark accent cards (Dashboard)
      '--gold-on-dark': ct.goldOnDark || ct.gold,
      '--green': ct.green, '--blue': ct.blue, '--amber': ct.amber, '--red': ct.red, '--purple': ct.purple,
      '--bg': palette.bg, '--bg2': palette.bg2, '--bg3': palette.bg3, '--bg4': palette.bg4, '--bg5': palette.bg5,
      '--glass': palette.glass, '--glass2': palette.glass2,
      '--border': palette.border, '--border2': palette.border2, '--border3': palette.border3,
      '--line': palette.line, '--line2': palette.line2, '--surface': palette.surface,
      '--text': palette.text, '--text2': palette.text2, '--text3': palette.text3,
      '--shadow': palette.shadow, '--shadow-lg': palette.shadowLg,
      '--shadow-accent': `0 4px 20px rgba(${accentRgb},${isDark ? '0.20' : '0.10'})`,
      '--navbar-bg': palette.navbarBg, '--titlebar-bg': palette.titlebarBg,
      '--stat-card-bg': palette.statCardBg, '--stat-card-border': palette.statCardBorder,
      '--card-bg': palette.cardBg, '--card-border': palette.cardBorder,
    };
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  }, [isDark, accent, accent2, accent3, accentRgb, accentDark, ct, palette, colorTheme]);

  useEffect(() => { applyTheme(); }, [applyTheme]);

  const toggleTheme = useCallback(() => {
    setMode(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      return next;
    });
  }, []);

  const changeMode = useCallback((newMode) => {
    setMode(newMode);
    localStorage.setItem('theme', newMode);
  }, []);

  const changeColorTheme = useCallback((themeName) => {
    if (!COLOR_THEMES[themeName]) return;
    setColorTheme(themeName);
    localStorage.setItem('colorTheme', themeName);
  }, []);

  return (
    <ThemeContext.Provider value={{
      mode, isDark, colorTheme, palette,
      accent, accent2, accent3, accentRgb, accentDark,
      ct, toggleTheme, changeMode, changeColorTheme,
      COLOR_THEMES
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

export { COLOR_THEMES };
