export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  bg: string;
  surface: string;
  card: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  border: string;
  borderFocus: string;
  text: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primaryHover: string;
  primarySubtle: string;
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;
  info: string;
  infoSubtle: string;
  sidebarBg: string;
  inputBg: string;
  overlay: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  bg: '#f1f5f9',
  surface: '#ffffff',
  card: '#ffffff',
  surfaceSubtle: '#f8fafc',
  surfaceElevated: '#ffffff',
  border: '#e2e8f0',
  borderFocus: '#2563eb',
  text: '#0f172a',
  textMuted: '#64748b',
  textInverse: '#ffffff',
  primary: '#2563eb',
  primaryHover: '#1d4ed8',
  primarySubtle: 'rgba(37, 99, 235, 0.1)',
  success: '#16a34a',
  successSubtle: 'rgba(22, 163, 74, 0.12)',
  warning: '#d97706',
  warningSubtle: 'rgba(217, 119, 6, 0.12)',
  danger: '#dc2626',
  dangerSubtle: 'rgba(220, 38, 38, 0.12)',
  info: '#0284c7',
  infoSubtle: 'rgba(2, 132, 199, 0.12)',
  sidebarBg: '#0f172a',
  inputBg: '#ffffff',
  overlay: 'rgba(15, 23, 42, 0.55)',
};

export const DARK_PALETTE: ThemePalette = {
  bg: '#090d16',
  surface: '#0f172a',
  card: '#111827',
  surfaceSubtle: '#1e293b',
  surfaceElevated: '#162033',
  border: '#1e293b',
  borderFocus: '#3b82f6',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  textInverse: '#ffffff',
  primary: '#3b82f6',
  primaryHover: '#2563eb',
  primarySubtle: 'rgba(59, 130, 246, 0.18)',
  success: '#22c55e',
  successSubtle: 'rgba(34, 197, 94, 0.16)',
  warning: '#f59e0b',
  warningSubtle: 'rgba(245, 158, 11, 0.16)',
  danger: '#ef4444',
  dangerSubtle: 'rgba(239, 68, 68, 0.16)',
  info: '#38bdf8',
  infoSubtle: 'rgba(56, 189, 248, 0.16)',
  sidebarBg: '#030712',
  inputBg: '#1e293b',
  overlay: 'rgba(0, 0, 0, 0.7)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

export const TYPOGRAPHY = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

export function getPalette(isDark: boolean): ThemePalette {
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}
