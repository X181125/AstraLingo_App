import { api } from './api.js';
import { h, messageBox, message } from './ui.js';

function recordingPlayer(path, signal, hasAudio) {
  const audio = h('audio', { controls: true, preload: 'metadata', 'aria-label': 'Bản ghi của học viên' });
  const playback = messageBox();
  let mediaUrl;
  signal.addEventListener('abort', () => {
    audio.pause();
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
  }, { once: true });
  let loadingAudio;
  function loadAudio() {
    if (!loadingAudio) loadingAudio = api(path + '/audio', { signal, binary: true }).then((blob) => {
      if (!signal.aborted && !audio.src) {
        mediaUrl = URL.createObjectURL(blob);
        audio.src = mediaUrl;
      }
    }).catch((error) => { loadingAudio = undefined; throw error; });
    return loadingAudio;
  }
  const play = hasAudio ? (second) => {
    void (async () => {
      try {
        await loadAudio();
        if (signal.aborted) return;
        if (second !== undefined) audio.currentTime = second;
        await audio.play();
        message(playback, '');
      } catch (error) {
        if (error.name !== 'AbortError') message(playback, error.message, true);
      }
    })();
  } : null;
  return { audio, playback, play, loadAudio };
}

export { recordingPlayer };
