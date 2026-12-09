import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_500Medium } from '@expo-google-fonts/nunito/500Medium';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/auth';
import { colors, fonts, useAppColors, vietnameseFonts } from '../src/theme';

function AppStack() {
  const theme = useAppColors();
  return <><StatusBar style={theme === colors ? 'dark' : 'light'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.paper }, animation: 'fade' }} /></>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    [fonts.regular]: Fredoka_400Regular,
    [fonts.medium]: Fredoka_500Medium,
    [fonts.semibold]: Fredoka_600SemiBold,
    [fonts.bold]: Fredoka_700Bold,
    [vietnameseFonts.regular]: Nunito_400Regular,
    [vietnameseFonts.medium]: Nunito_500Medium,
    [vietnameseFonts.semibold]: Nunito_600SemiBold,
    [vietnameseFonts.bold]: Nunito_700Bold,
  });
  if (!loaded && !error) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper }}><ActivityIndicator color={colors.purple} /></View>;
  return <SafeAreaProvider><AuthProvider><AppStack /></AuthProvider></SafeAreaProvider>;
}
