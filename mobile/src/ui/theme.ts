import { useColorScheme } from 'react-native';
import { useAuth } from '@/core/auth';

export const colors = {
  ink: '#202244',
  muted: '#53647A',
  purple: '#0961F5',
  purpleDark: '#1252B6',
  lavender: '#E8F1FF',
  paper: '#F5F9FF',
  white: '#FFFFFF',
  border: '#DFE9F5',
  green: '#548A71',
  error: '#BC4359',
};
export const fonts = {
  regular: 'Fredoka_400Regular',
  medium: 'Fredoka_500Medium',
  semibold: 'Fredoka_600SemiBold',
  bold: 'Fredoka_700Bold',
} as const;
export const vietnameseFonts = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_500Medium',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
} as const;
export const heading = fonts.semibold;

const dark = {
  ...colors,
  paper: '#16131F',
  white: '#241F30',
  ink: '#F3EEFA',
  muted: '#BDB2D0',
  lavender: '#322449',
  border: '#433852',
  purple: '#BCA5FA',
  purpleDark: '#D2C2FE',
  green: '#A0D0B6',
  error: '#F4A8B5',
};

export function useAppColors() {
  const { user } = useAuth();
  const system = useColorScheme();
  const appearance = user?.preferences?.appearance;
  return appearance === 'dark' || (appearance === 'system' && system === 'dark') ? dark : colors;
}
