import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { api } from '@/core/api';
import { uploadRecording, type Recording } from '@/core/audio';
import { useAuth } from '@/core/auth';
import { type Annotation, type Attempt, type Practice } from '@/models/learning';

export function usePracticeSession(lesson: Practice, path: string, initialPanel?: string, attemptId?: string) {
  const { panel, from } = useLocalSearchParams<{ panel?: string; from?: string }>();
  const guided = from === 'journey';
  const requested = initialPanel ?? panel;
  const objective = ['READING', 'LISTENING'].includes(lesson.contentType);
  const [section, setSection] = useState(
    requested && (['overview', 'practice', 'history', 'review', 'result', 'submission'].includes(requested) ||
      (objective && requested === 'notes')) ? requested : guided ? 'practice' : 'overview',
  );
  const overview = section === 'overview';
  const auth = useAuth();
  const action = useAction();
  const attempts = useFocusedData<Attempt[]>(path + '/attempts');
  const marks = useFocusedData<Annotation[]>(
    ['READING', 'LISTENING'].includes(lesson.contentType) ? path + '/annotations' : null,
  );
  const ai = useFocusedData<{ available: boolean; provider: 'openai' | 'gemini' | null }>('/learn/ai/capabilities');
  const [selected, setSelected] = useState<Attempt>();
  const [text, setText] = useState('');
  const [audio, setAudio] = useState<Recording>();
  const [audioId, setAudioId] = useState<string>();
  const [recording, setRecording] = useState(false);
  const [autoSpeakingFeedback, setAutoSpeakingFeedback] = useState(true);
  const [generatingFeedback, setGeneratingFeedback] = useState(false);
  const [draftId, setDraftId] = useState<string>();
  const [dirty, setDirty] = useState(false);
  const writing = lesson.contentType === 'WRITING';
  const speaking = lesson.contentType === 'SPEAKING';
  const owned = lesson.ownerId === auth.user?.id;
  const published = lesson.status === 'PUBLISHED';
  const highlights = (marks.data ?? []).filter((mark) => mark.kind === 'HIGHLIGHT').map((mark) => mark.quote);
  const resumable = attempts.data?.find((attempt) => attempt.state === 'DRAFT');
  const current = selected && (attempts.data?.find((attempt) => attempt.id === selected.id) ?? selected);
  const official = current?.writingReview ?? current?.speakingReview;
  const audioCues = !writing && selected?.feedback && 'segments' in selected.feedback ? selected.feedback.segments : undefined;
  const transcript = selected?.response.segments?.map((line) => ({ second: line.startSec, text: line.text }));

  React.useEffect(() => {
    if (!initialPanel || !attempts.data) return;
    const row = attemptId
      ? attempts.data.find(a => String(a.publicId) === attemptId || a.id === attemptId)
      : ['result', 'review', 'submission'].includes(initialPanel)
        ? attempts.data.find(a => a.state !== 'DRAFT')
        : undefined;
    if (row && row.state !== 'DRAFT') setSelected(current => !current || current.id === row.id ? row : current);
  }, [attempts.data, initialPanel, attemptId]);
  function selectAttempt(item: Attempt) {
    setSelected(item);
    if (item.state !== 'DRAFT') return;
    if (!overview) setSection('practice');
    if (draftId === item.id) return;
    setDraftId(item.id);
    setDirty(false);
    setText(item.response.text ?? '');
    setAudio(undefined);
    setAudioId(item.response.audioId);
  }

  async function scoreAttempt(id: string) {
    const item = await api<Attempt>(`/study/attempts/${id}/feedback`, {
      token: auth.token,
      method: 'POST',
      timeoutMs: 55_000,
    });
    setSelected((old) => old?.id === item.id ? item : old);
    attempts.reload();
  }

  async function save(submit: boolean) {
    let uploaded = audioId;
    if (audio && !uploaded) {
      uploaded = await uploadRecording(auth.token, audio);
      setAudioId(uploaded);
    }
    const data = await api<Attempt>(path + '/submission', {
      token: auth.token,
      method: 'POST',
      body: { text, audioId: uploaded, attemptId: draftId, submit },
    });
    attempts.reload();
    setSelected(data);
    setDraftId(submit ? undefined : data.id);
    setDirty(false);
    if (!submit && !draftId && uploaded) setAudio(undefined);
    if (submit) {
      setText('');
      setAudio(undefined);
      setAudioId(undefined);
      setSection('result');
    }
    action.setSuccess(submit ? 'Đã nộp bài. Bạn có thể xem lại trong lịch sử.' : 'Đã lưu bản nháp.');
    if (submit && speaking && autoSpeakingFeedback && ai.data?.available) {
      setGeneratingFeedback(true);
      try {
        await scoreAttempt(data.id);
      } catch {
        action.setSuccess('Giáo viên đã nhận bài. Bạn có thể thử lại phần chấm AI trong lịch sử.');
      } finally {
        setGeneratingFeedback(false);
      }
    }
  }

  function updateWriting(value: string) {
    setText(value);
    const saved = attempts.data?.find(item => item.id === draftId)?.response.text;
    setDirty(value !== (saved ?? ''));
  }

  function updateRecording(value: Recording) {
    setAudio(value);
    setAudioId(undefined);
    setDirty(true);
  }

  async function submitAnswers(answers: number[]) {
    const item = await api<Attempt>(path + '/assessment', {
      token: auth.token,
      method: 'POST',
      body: { answers: lesson.questions.map((_, index) => answers[index] ?? -1) },
    });
    setSelected(item);
    attempts.reload();
    if (!overview) setSection(guided ? 'result' : 'history');
  }

  return {
    section, setSection, guided, objective, overview, writing, speaking, owned, published,
    action, attempts, marks, ai, highlights, selected, selectAttempt, setSelected, scoreAttempt,
    official, audioCues, transcript, draftId, resumable, dirty, generatingFeedback,
    text, audio, audioId, recording, setRecording, updateWriting, updateRecording,
    autoSpeakingFeedback, setAutoSpeakingFeedback, save, submitAnswers,
  };
}

export type PracticeSession = ReturnType<typeof usePracticeSession>;
