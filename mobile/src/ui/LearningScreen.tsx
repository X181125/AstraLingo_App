import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/core/auth';
import { tabs } from '@/navigation/tabs';
import { heading, useAppColors } from './theme';
import { Text } from './typography';

export function LearningScreen({
  title,
  subtitle,
  back = false,
  children,
}: PropsWithChildren<{ title: string; subtitle?: string; back?: boolean }>) {
  const auth = useAuth();
  const route = useSegments()[0] as string;
  const c = useAppColors();
  if (auth.loading) return <ActivityIndicator color={c.purple} style={{ flex: 1 }} />;
  if (!auth.user) return <Redirect href={auth.connectionError ? '/' : '/login'} />;
  return (
    <SafeAreaView
      edges={['top', ...(back ? ['bottom' as const] : [])]}
      style={{ flex: 1, backgroundColor: c.paper }}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.screen}>
        {!!title && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 }}>
              {back && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Quay lại"
                  hitSlop={8}
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/study'))}
                  style={{ padding: 8 }}
                >
                  <Ionicons name="chevron-back" size={24} color={c.ink} />
                </Pressable>
              )}
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: heading,
                  fontSize: back ? 22 : 28,
                  color: c.ink,
                  flex: 1,
                  textAlign: back ? 'center' : 'left',
                }}
              >
                {title}
              </Text>
              {back && <View style={{ width: 40 }} />}
            </View>
            {!!subtitle && <Text style={{ color: c.muted, fontSize: 15, lineHeight: 21 }}>{subtitle}</Text>}
          </View>
        )}
        {children}
      </ScrollView>
      {['flashcards', 'practice', 'settings', 'course'].includes(route) && (
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: c.white,
            borderTopWidth: 1,
            borderColor: c.border,
            minHeight: 53,
          }}
        >
          {tabs.map(({ name, title, icon }) => {
            const active = name === (route === 'settings' ? 'profile' : route === 'course' ? 'home' : 'study');
            const color = active ? c.purple : c.muted;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => router.navigate('/' + name)}
                style={{ flex: 1, gap: 2, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name={icon} size={20} color={color} />
                <Text style={{ fontSize: 11, color }}>{title}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { width: '100%', maxWidth: 920, alignSelf: 'center', padding: 20, paddingBottom: 40, gap: 18 },
});
