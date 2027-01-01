import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

// The web Expo player discards play()'s promise. Keep it so a quick pause,
// navigation or replacement of the recording cannot leak a rejected promise.
export function useRecordingPreview(uri?: string) {
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useFocusEffect(useCallback(() => {
    setPlaying(false);
    if (!uri) return;
    const audio = new Audio(uri);
    player.current = audio;
    audio.onplaying = () => setPlaying(true);
    audio.onpause = audio.onended = () => setPlaying(false);
    return () => {
      player.current = null;
      audio.onplaying = audio.onpause = audio.onended = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [uri]));

  function pause() {
    player.current?.pause();
  }

  async function toggle() {
    const audio = player.current;
    if (!audio) return;
    if (!audio.paused) return pause();
    try {
      await audio.play();
    } catch (error) {
      if (player.current !== audio || (error instanceof DOMException && error.name === 'AbortError' && audio.paused)) return;
      throw new Error('Không phát được bản ghi. Hãy thử ghi lại.');
    }
  }

  return { playing, pause, toggle };
}
