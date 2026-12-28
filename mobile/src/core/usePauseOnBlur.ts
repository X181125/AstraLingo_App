import { useEffect } from 'react';
import { useNavigation } from 'expo-router';
import type { AudioPlayer } from 'expo-audio';

export function usePauseOnBlur(player: AudioPlayer) {
  const navigation = useNavigation();
  // Pause screens kept on the stack. Expo releases the player itself on unmount.
  useEffect(() => navigation.addListener('blur', () => {
    if (player.playing) player.pause();
  }), [navigation, player]);
}
