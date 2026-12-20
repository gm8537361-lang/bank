import { ThemePresetId, ThemeSettings } from '../types';

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  sidebarColor: string;
  textColor: string;
  recommendedMode: 'light' | 'dark';
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: 'navy_gold',
    name: 'Navy + Gold',
    description: 'Signature deep navy institutional canvas with brushed gold accents.',
    primaryColor: '#0F2547',
    secondaryColor: '#1E4B8F',
    accentColor: '#B8933A',
    backgroundColor: '#F3F5F8',
    sidebarColor: '#0C1D38',
    textColor: '#0F172A',
    recommendedMode: 'light',
  },
  {
    id: 'banking_blue',
    name: 'Banking Blue',
    description: 'Crisp corporate sapphire blues for modern commercial branch operations.',
    primaryColor: '#123B7A',
    secondaryColor: '#2563EB',
    accentColor: '#0EA5E9',
    backgroundColor: '#F2F6FB',
    sidebarColor: '#0F2952',
    textColor: '#0F172A',
    recommendedMode: 'light',
  },
  {
    id: 'royal_purple',
    name: 'Royal Purple',
    description: 'Executive plum-indigo styling tailored for private wealth branches.',
    primaryColor: '#2E1A47',
    secondaryColor: '#5B3788',
    accentColor: '#C59B3F',
    backgroundColor: '#F5F3F8',
    sidebarColor: '#211234',
    textColor: '#181024',
    recommendedMode: 'light',
  },
  {
    id: 'emerald_green',
    name: 'Emerald Green',
    description: 'Calm reserve-bank green paired with warm brass indicators.',
    primaryColor: '#0B3D2E',
    secondaryColor: '#157355',
    accentColor: '#C29A45',
    backgroundColor: '#F2F7F5',
    sidebarColor: '#082B20',
    textColor: '#0D1F19',
    recommendedMode: 'light',
  },
  {
    id: 'charcoal_black',
    name: 'Charcoal Black',
    description: 'High-contrast executive dark slate workspace with subtle amber highlights.',
    primaryColor: '#1E293B',
    secondaryColor: '#334155',
    accentColor: '#D4A843',
    backgroundColor: '#0B101A',
    sidebarColor: '#070B12',
    textColor: '#F1F5F9',
    recommendedMode: 'dark',
  },
  {
    id: 'clean_white',
    name: 'Clean White',
    description: 'Bright high-legibility white branch desk with refined slate chrome.',
    primaryColor: '#1E3A5F',
    secondaryColor: '#3B5998',
    accentColor: '#B8933A',
    backgroundColor: '#F8FAFC',
    sidebarColor: '#1B2A41',
    textColor: '#0F172A',
    recommendedMode: 'light',
  },
];

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  presetId: 'navy_gold',
  mode: 'light',
  primaryColor: THEME_PRESETS[0].primaryColor,
  secondaryColor: THEME_PRESETS[0].secondaryColor,
  accentColor: THEME_PRESETS[0].accentColor,
  backgroundColor: THEME_PRESETS[0].backgroundColor,
  sidebarColor: THEME_PRESETS[0].sidebarColor,
  textColor: THEME_PRESETS[0].textColor,
  updatedAt: new Date().toISOString(),
};

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return `rgba(184, 147, 58, ${alpha})`;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return `rgba(184, 147, 58, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isColorDark(hex: string): boolean {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return true;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

export function applyThemeToDocument(theme: ThemeSettings): void {
  const root = document.documentElement;
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.style.setProperty('--idrisi-primary', theme.primaryColor);
  root.style.setProperty('--idrisi-secondary', theme.secondaryColor);
  root.style.setProperty('--idrisi-accent', theme.accentColor);
  root.style.setProperty('--idrisi-accent-soft', hexToRgba(theme.accentColor, 0.14));
  root.style.setProperty('--idrisi-sidebar', theme.sidebarColor);
  root.style.setProperty(
    '--idrisi-sidebar-text',
    isColorDark(theme.sidebarColor) ? '#E2E8F0' : '#0F172A'
  );

  if (theme.mode === 'dark') {
    root.style.setProperty('--idrisi-bg', isColorDark(theme.backgroundColor) ? theme.backgroundColor : '#0B1220');
    root.style.setProperty('--idrisi-text', isColorDark(theme.textColor) ? '#F1F5F9' : theme.textColor);
  } else {
    root.style.setProperty('--idrisi-bg', isColorDark(theme.backgroundColor) ? '#F3F5F8' : theme.backgroundColor);
    root.style.setProperty('--idrisi-text', isColorDark(theme.textColor) ? theme.textColor : '#0F172A');
  }
}
