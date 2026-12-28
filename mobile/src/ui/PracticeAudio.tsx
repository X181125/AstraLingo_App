import { API_URL } from '@/core/api';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFocusEffect, useNavigation } from 'expo-router';
import { usePauseOnBlur } from '@/core/usePauseOnBlur';
import { Linking, Platform, View } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Speech from 'expo-speech';
import * as Documents from 'expo-document-picker';
import { Button } from './UI';
import { useAction } from '@/core/useAction';
import { ActionNotice, Choice, Copy, Highlighted, Section } from './Learning';
import { useAuth } from '@/core/auth';
import { getPlayback, readRecording, type Recording } from '@/core/audio';
import { duration, type Transcript } from '@/models/learning';

export function Recorder({
  onRecorded,
  allowFile = false,
  onRecordingChange,
  disabled = false,
}: {
  onRecorded: (recording: Recording) => void;
  allowFile?: boolean;
  onRecordingChange?: (recording: boolean) => void;
  disabled?: boolean;
}) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const action = useAction();
  const [mic, setMic] = useState(false);
  const [needsSettings, setNeedsSettings] = useState(false);
  const [uri, setUri] = useState<string>();
  const player = useAudioPlayer(uri ?? null);
  const playback = useAudioPlayerStatus(player);
  const recording = useRef(false);
  const session = useRef(0);
  const navigation = useNavigation();
  usePauseOnBlur(player);
  useLayoutEffect(() => {
    function interrupt() {
      ++session.current;
      if (recording.current) {
        recording.current = false;
        void recorder.stop().catch(() => undefined);
        void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
        setMic(false);
      }
      onRecordingChange?.(false);
    }
    const unsubscribe = navigation.addListener('blur', interrupt);
    // Layout cleanup runs before expo-audio releases its native recorder.
    return () => { unsubscribe(); interrupt(); };
  }, [navigation, recorder, onRecordingChange]);
  useEffect(() => () => {
    if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
  }, [uri]);

  async function stop() {
    if (!recording.current) return;
    recording.current = false;
    const current = session.current;
    try {
      await recorder.stop();
      if (!recorder.uri) throw new Error('Chưa nhận được bản ghi. Hãy thử ghi lại.');
      const sample = await readRecording(recorder.uri);
      if (session.current !== current) return;
      setUri(recorder.uri);
      onRecorded(sample);
    } finally {
      setMic(false);
      onRecordingChange?.(false);
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    }
  }
  useEffect(() => {
    if (!mic) return;
    const timeout = setTimeout(() => void action.run(stop), 90_000);
    return () => clearTimeout(timeout);
  }, [mic]);
  return (
    <View style={{ gap: 10 }}>
      <ActionNotice action={action} />
      {mic ? (
        <>
          <Copy>Đang ghi {duration(state.durationMillis / 1000)} / 1:30</Copy>
          <Button label="Dừng ghi âm" loading={action.busy} onPress={() => void action.run(stop)} />
        </>
      ) : (
        <Button
          label={uri ? 'Ghi lại' : 'Bắt đầu ghi âm'}
          icon="mic-outline"
          loading={action.busy}
          disabled={disabled}
          onPress={() =>
            void action.run(async () => {
              if (Platform.OS === 'web' && !globalThis.isSecureContext) {
                throw new Error('Trình duyệt cần HTTPS hoặc localhost để bật microphone.');
              }
              const current = session.current;
              onRecordingChange?.(true);
              try {
                const permission = await AudioModule.requestRecordingPermissionsAsync();
                if (current !== session.current) return;
                setNeedsSettings(!permission.granted && !permission.canAskAgain);
                if (!permission.granted) {
                  throw new Error(Platform.OS === 'web'
                    ? 'Hãy cho phép microphone trong cài đặt của trang rồi thử lại.'
                    : 'Hãy cho phép AstraLingo dùng microphone trong Cài đặt rồi thử lại.');
                }
                if (playback.playing) player.pause();
                await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
                if (current !== session.current) return;
                await recorder.prepareToRecordAsync();
                if (current !== session.current) {
                  // Expo Web acquires the microphone in prepare and releases it on stop.
                  if (Platform.OS === 'web') recorder.record();
                  await recorder.stop();
                  return;
                }
                recorder.record();
                recording.current = true;
                setMic(true);
              } finally {
                if (!recording.current) {
                  onRecordingChange?.(false);
                  await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
                }
              }
            })
          }
        />
      )}
      {needsSettings && Platform.OS !== 'web' && !mic && (
        <Button secondary label="Mở cài đặt quyền mic" onPress={() => void action.run(Linking.openSettings)} />
      )}
      {!!uri && !mic && (
        <Button
          secondary
          label={playback.playing ? 'Tạm dừng bản ghi' : 'Nghe bản ghi mới'}
          onPress={() =>
            void action.run(async () => {
              if (playback.playing) {
                player.pause();
                return;
              }
              if (playback.didJustFinish || playback.currentTime >= playback.duration) await player.seekTo(0);
              player.play();
            })
          }
        />
      )}
      {allowFile && !mic && (
        <Button
          secondary
          label="Chọn tệp âm thanh"
          disabled={action.busy || disabled}
          onPress={() =>
            void action.run(async () => {
              const result = await Documents.getDocumentAsync({
                type: 'audio/*',
                copyToCacheDirectory: true,
              });
              if (result.canceled) return;
              const file = result.assets[0];
              const extension = file.name.split('.').at(-1)?.toLowerCase();
              const byExtension: Record<string, string> = {
                mp3: 'audio/mpeg',
                m4a: 'audio/mp4',
                wav: 'audio/wav',
                webm: 'audio/webm',
                ogg: 'audio/ogg',
              };
              const mime = extension && byExtension[extension];
              if (!mime) throw new Error('Chọn tệp MP3, M4A, WAV, WebM hoặc OGG.');
              const recording = await readRecording(file.uri, mime);
              setUri(file.uri);
              onRecorded(recording);
            })
          }
        />
      )}
    </View>
  );
}

export function Listen({
  body,
  transcript,
  audioId,
  audioUrl,
  initiallyShown = false,
  highlights = [],
  feedbackCues = [],
}: {
  initiallyShown?: boolean;
  body?: string;
  transcript?: Transcript[];
  audioId?: string;
  audioUrl?: string;
  highlights?: string[];
  feedbackCues?: { second: number; comment: string }[];
}) {
  const { token } = useAuth();
  const source = audioUrl?.startsWith('/api/') ? API_URL.replace(/\/api\/?$/, '') + audioUrl : audioUrl;
  const player = useAudioPlayer(source ?? null);
  const status = useAudioPlayerStatus(player);
  const action = useAction();
  const [shown, setShown] = useState(initiallyShown);
  const [mode, setMode] = useState<'normal' | 'shadow'>('normal');
  const cached = useRef<{ id: string; expiresAt?: number; cleanup: () => void } | null>(null);
  const session = useRef(0);
  usePauseOnBlur(player);
  useFocusEffect(useCallback(() => () => {
    ++session.current;
    if (!audioId && !source) void Speech.stop().catch(() => undefined);
  }, [audioId, source]));
  useEffect(() => () => {
    cached.current?.cleanup();
    cached.current = null;
  }, [audioId]);
  async function play(start?: number) {
    const current = session.current;
    if (audioId || source) {
      if (start === undefined && status.playing) {
        player.pause();
        return;
      }
      if (audioId && (cached.current?.id !== audioId || (cached.current.expiresAt ?? Infinity) <= Date.now())) {
        const media = await getPlayback(token, audioId);
        if (current !== session.current) {
          media.cleanup();
          return;
        }
        cached.current?.cleanup();
        player.replace(media.uri);
        cached.current = { id: audioId, expiresAt: media.expiresAt, cleanup: media.cleanup };
      }
      if (start !== undefined || status.didJustFinish) await player.seekTo(start ?? 0);
      if (current !== session.current) return;
      player.setPlaybackRate(mode === 'shadow' ? 0.8 : 1);
      player.play();
      return;
    }
    if (!body) return;
    await Speech.stop();
    if (current !== session.current) return;
    const segment = start !== undefined ? transcript?.find((part) => part.second === start)?.text : undefined;
    Speech.speak(segment ?? body, {
      language: 'en-US',
      rate: mode === 'shadow' ? 0.75 : 0.95,
      onError: () => {
        void action.run(async () => {
          throw new Error('Thiết bị không phát được giọng đọc tiếng Anh.');
        });
      },
    });
  }
  return (
    <View style={{ gap: 10 }}>
      <ActionNotice action={action} />
      <Button
        label={status.playing ? 'Tạm dừng' : audioId || source ? 'Phát âm thanh' : 'Nghe giọng đọc mẫu'}
        icon="volume-high-outline"
        loading={action.busy}
        onPress={() => void action.run(() => play())}
      />
      {!audioId && !source && (
        <Button
          label="Dừng đọc"
          secondary
          onPress={() => void action.run(() => Speech.stop())}
        />
      )}
      {feedbackCues.length > 0 && (audioId || source) && (
        <Section title="Nghe lại theo nhận xét">
          {feedbackCues.map((cue, index) => (
            <Choice key={index} label={`${duration(cue.second)} · ${cue.comment}`}
              onPress={() => void action.run(() => play(cue.second))} />
          ))}
        </Section>
      )}
      {body && (
        <>
          <Choice
            label={mode === 'shadow' ? 'Luyện nhại: tốc độ chậm' : 'Bật luyện nhại'}
            selected={mode === 'shadow'}
            onPress={() => {
              const next = mode === 'shadow' ? 'normal' : 'shadow';
              if (status.playing) player.setPlaybackRate(next === 'shadow' ? 0.8 : 1);
              setMode(next);
            }}
          />
          <Button
            label={shown ? 'Ẩn transcript' : 'Xem transcript'}
            secondary
            onPress={() => setShown((current) => !current)}
          />
          {shown &&
            (transcript?.length ? (
              transcript.map((part) => (
                <Choice
                  key={part.second}
                  label={`${duration(part.second)} · ${part.text}`}
                  onPress={() => void action.run(() => play(part.second))}
                >
                  {duration(part.second)} · <Highlighted text={part.text} quotes={highlights} />
                </Choice>
              ))
            ) : (
              <Copy selectable>
                <Highlighted text={body} quotes={highlights} />
              </Copy>
            ))}
        </>
      )}
    </View>
  );
}
