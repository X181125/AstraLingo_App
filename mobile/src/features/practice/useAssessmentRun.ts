import { useEffect, useState } from 'react';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';

export type Question = {
  id: number;
  questionType: string;
  questionText: string;
  options: { id: number; optionText: string }[];
};
type Run = { id: number; questions: Question[]; answersJson: Selection[]; finishedAt: string | null; score: number | null };
export type Result = {
  score: number;
  correctCount: number;
  totalGradable: number;
  questions: { questionId: number; isCorrect: boolean; explanation: string | null; correctOptionIds: number[] }[];
};
type Response = { attempt: Run; result: Result | null };
export type Selection = { questionId: number; selectedOptionId?: number; answerText?: string };

export function useAssessmentRun(prefix: string, group: string, screen?: string, target?: string) {
  const { token } = useAuth();
  const action = useAction();
  const history = useFocusedData<Run[]>(prefix + '/attempts/mine');
  const [run, setRun] = useState<Run>();
  const [saveFailed, setSaveFailed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [choices, setChoices] = useState<Record<number, Selection>>({});
  const capabilities = useFocusedData<{ available: boolean }>('/learn/ai/capabilities');
  function showRun({ attempt, result }: Response) {
    setSaveFailed(false);
    setRun(attempt);
    setResult(result);
    setChoices(Object.fromEntries((attempt.answersJson ?? []).map(answer => [answer.questionId, answer])));
  }
  async function open(attempt: Run) {
    showRun(await api<Response>('/' + group + '-attempts/' + attempt.id, { token }));
  }
  const objectiveHistory = ['result', 'review', 'progress', 'attempts'].includes(screen ?? '');
  const chooseRun = target && /^\d+$/.test(target) ? Number(target) : undefined;
  const [openedTarget, setOpenedTarget] = useState(false);
  useEffect(() => {
    if (openedTarget || !objectiveHistory || !history.data?.length) return;
    const entry = chooseRun
      ? history.data.find((row) => row.id === chooseRun)
      : ['result', 'review'].includes(screen ?? '')
        ? history.data.find((row) => row.finishedAt)
        : undefined;
    if (entry) {
      setOpenedTarget(true);
      void action.run(() => open(entry));
    }
  }, [chooseRun, screen, history.data, openedTarget]);

  async function start(assessmentId: number) {
    const attempt = await api<Run>(prefix + '/attempts', {
      method: 'POST', token, body: { assessmentId },
    });
    showRun({ attempt, result: null });
    history.reload();
  }

  function discard() {
    setSaveFailed(false);
    setRun(undefined);
    history.reload();
  }

  async function submit() {
    if (!run || result) return;
    const saved = await api<Response>('/' + group + '-attempts/' + run.id + '/submit', {
      method: 'PATCH', token, body: { answers: Object.values(choices) },
    });
    showRun(saved);
    history.reload();
  }

  function closeRun() {
    if (!run || action.busy) return;
    void action.run(async () => {
      if (!result) {
        try {
          await api('/' + group + '-attempts/' + run.id + '/answers', {
            method: 'PATCH', token, body: { answers: Object.values(choices) },
          });
        } catch (error) {
          setSaveFailed(true);
          throw error;
        }
      }
      discard();
    });
  }

  return { run, action, history, open, start, chooseRun, objectiveHistory, capabilities, group,
    result, choices, setChoices, closeRun, discard, submit, saveFailed };
}

export type AssessmentSession = ReturnType<typeof useAssessmentRun>;
