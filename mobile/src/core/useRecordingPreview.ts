import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { usePauseOnBlur } from './usePauseOnBlur';

export function useRecordingPreview(uri?: string) {
  const player = useAudioPlayer(uri ?? null);
  const status = useAudioPlayerStatus(player);
  usePauseOnBlur(player);

  function pause() {
    if (status.playing) player.pause();
  }

  async function toggle() {
    if (status.playing) return pause();
    if (status.didJustFinish || status.currentTime >= status.duration) await player.seekTo(0);
    player.play();
  }

  return { playing: status.playing, pause, toggle };
}
