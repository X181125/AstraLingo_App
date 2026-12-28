import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';

// Only intercept hardware back for an active step inside a screen, not the whole stack.
export function useAndroidBack(onBack?: () => void) {
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android' || !onBack) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]));
}
