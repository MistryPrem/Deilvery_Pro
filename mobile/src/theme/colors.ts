export interface ThemeColors {
  background: string;
  card: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryLight: string;
  cardHeader: string;
  inputBg: string;
  divider: string;
}

export const lightColors: ThemeColors = {
  background: '#f1f5f9',
  card: '#ffffff',
  surface: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  primary: '#2563eb',
  primaryLight: '#eff6ff',
  cardHeader: '#0f172a',
  inputBg: '#f8fafc',
  divider: '#f1f5f9',
};

export const darkColors: ThemeColors = {
  background: '#090d16',
  card: '#111827',
  surface: '#0f172a',
  border: '#1f2937',
  text: '#f8fafc',
  textMuted: '#9ca3af',
  primary: '#3b82f6',
  primaryLight: '#1e293b',
  cardHeader: '#030712',
  inputBg: '#1f2937',
  divider: '#1f2937',
};

export const getTheme = (isDark: boolean): ThemeColors => (isDark ? darkColors : lightColors);
