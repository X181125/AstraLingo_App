import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Section, Panel, Copy, Input, Pending, ActionNotice } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';
import { SetDetail } from './AssessmentEditor';
import { useAssessmentRun } from './useAssessmentRun';
import { AssessmentAttempt } from './AssessmentAttempt';

type SetInfo = { id: number; title: string; isActive: boolean; questionCount: number };
const emptyQuestion = () => ({ prompt: '', answer: '', other: '' });

export default function AssessmentSets() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: string }>();
  if (!id || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647 || (kind !== 'reading' && kind !== 'listening')) {
    return <LearningScreen title="Bộ câu hỏi" back>
      <Copy>Liên kết chưa đúng. Hãy chọn một bài đọc hoặc nghe để mở bộ câu hỏi.</Copy>
      <Button label="Chọn bài luyện" onPress={() => router.replace('/study/tools')} />
    </LearningScreen>;
  }
  return <AssessmentWorkspace key={`${kind}:${id}`} id={id} kind={kind} />;
}

export function AssessmentWorkspace({
  id,
  kind,
  screen,
  target,
  assessmentId,
  footer,
}: {
  id: string;
  kind: string;
  screen?: string;
  target?: string;
  assessmentId?: string;
  footer?: React.ReactNode;
}) {
  const { token, user } = useAuth();
  const item = useFocusedData<{ authorId: string | null; title: string }>('/content-items/' + id);
  const group = kind === 'listening' ? 'listening' : 'reading';
  const prefix = '/' + (group === 'listening' ? 'listening-audios' : 'reading-passages') + '/' + id;
  const sets = useFocusedData<SetInfo[]>(prefix + '/assessments');
  const session = useAssessmentRun(prefix, group, screen, target);
  const { run, history, action, open, start, chooseRun, objectiveHistory, closeRun, capabilities } = session;
  const [title, setTitle] = useState('');
  const [draft, setDraft] = useState([emptyQuestion()]);
  const [showEditor, edit] = useState(target === 'create');
  const owner = !!user && item.data?.authorId === user.id;
  function update(index: number, patch: Partial<ReturnType<typeof emptyQuestion>>) {
    setDraft((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }
  const titles: Record<string, string> = {
    assessments: 'Assessments',
    quiz: 'Reading Quiz',
    attempt: 'Assessment Questions',
    attempts: 'Attempts',
    result: 'Result',
    review: 'Answer Review',
    progress: 'Progress & History',
    questions: 'Manage Questions',
    assessment: 'Manage Assessments',
  };
  const setId =
    screen === 'assessments' && chooseRun
      ? String(chooseRun)
      : screen === 'questions'
        ? assessmentId
        : undefined;
  if (setId)
    return (
      <SetDetail
        id={setId}
        lessonId={id}
        group={group}
        editAllowed={owner}
        editMode={screen === 'questions' || (target !== undefined && assessmentId === 'edit')}
      />
    );
  return (
    <LearningScreen
      onBack={run ? closeRun : undefined}
      title={
        target === 'create' ? 'Create Assessment' : (titles[screen ?? ''] ?? item.data?.title ?? 'Bộ câu hỏi')
      }
      subtitle={item.data?.title}
      back
    >
      <Pending {...item} />
      <ActionNotice action={action} />
      {run ? (
        <AssessmentAttempt session={session} />
      ) : (
        <>
          {!objectiveHistory && target !== 'create' && (
            <Section title="Chọn bộ câu hỏi">
              <Pending {...sets} />
              {sets.data?.length === 0 && <Copy>Bài này chưa có bộ câu hỏi.</Copy>}
              {sets.data?.map((s) => (
                <Panel key={s.id}>
                  <Copy>
                    {s.title} · {s.questionCount} câu{s.isActive ? ' · Đang dùng' : ''}
                  </Copy>
                  {screen && (
                    <Button
                      secondary
                      label={screen === 'questions' ? 'Edit questions' : 'View detail'}
                      onPress={() =>
                        router.push(
                          '/study/content/' +
                            group +
                            '/' +
                            id +
                            '/assessments/' +
                            (screen === 'questions' ? 'edit/' : '') +
                            s.id,
                        )
                      }
                    />
                  )}
                  <Button
                    label="Bắt đầu làm bộ này"
                    disabled={action.busy || !s.questionCount}
                    onPress={() =>
                      void action.run(() => start(s.id))
                    }
                  />
                  {owner && !s.isActive && (
                    <Button
                      label="Đặt làm bộ chính"
                      secondary
                      disabled={action.busy}
                      onPress={() =>
                        void action.run(async () => {
                          await api('/' + group + '-assessments/' + s.id + '/active', {
                            method: 'PATCH',
                            token,
                          });
                          sets.reload();
                        })
                      }
                    />
                  )}
                </Panel>
              ))}
            </Section>
          )}
          {target === 'create' && item.data && !owner && <Copy>Only the author can create assessments.</Copy>}
          {owner && !objectiveHistory && (
            <Section title="Soạn đề">
              <Button
                label={showEditor ? 'Đóng trình soạn' : 'Tạo bộ câu hỏi'}
                secondary
                disabled={action.busy}
                onPress={() => edit((v) => !v)}
              />
              {showEditor && (
                <>
                  <Input editable={!action.busy} maxLength={120} label="Tên bộ câu hỏi" value={title} onChangeText={setTitle} />
                  {draft.map((q, i) => (
                    <Panel key={i}>
                      <Input
                        label={`Câu hỏi ${i + 1}`}
                        editable={!action.busy} maxLength={1000}
                        value={q.prompt}
                        onChangeText={(prompt) => update(i, { prompt })}
                      />
                      <Input
                        label="Đáp án đúng"
                        editable={!action.busy} maxLength={500}
                        value={q.answer}
                        onChangeText={(answer) => update(i, { answer })}
                      />
                      <Input
                        label="Phương án còn lại"
                        editable={!action.busy} maxLength={500}
                        value={q.other}
                        onChangeText={(other) => update(i, { other })}
                      />
                    </Panel>
                  ))}
                  <Button
                    label="Thêm câu hỏi"
                    secondary
                    disabled={action.busy || draft.length >= 40}
                    onPress={() => setDraft((rows) => [...rows, emptyQuestion()])}
                  />
                  <Button
                    label="Lưu bộ câu hỏi"
                    loading={action.busy}
                    disabled={
                      !title.trim() ||
                      draft.some((q) => !q.prompt.trim() || !q.answer.trim() || !q.other.trim())
                    }
                    onPress={() =>
                      void action.run(async () => {
                        const questions = draft.map((q, i) => ({
                          questionType: 'MCQ',
                          questionText: q.prompt,
                          options:
                            i % 2
                              ? [
                                  { optionText: q.answer, isCorrect: true },
                                  { optionText: q.other, isCorrect: false },
                                ]
                              : [
                                  { optionText: q.other, isCorrect: false },
                                  { optionText: q.answer, isCorrect: true },
                                ],
                        }));
                        await api(prefix + '/assessments', {
                          method: 'POST',
                          token,
                          body: { title, questions },
                        });
                        action.setSuccess('Đã lưu bộ câu hỏi.');
                        setTitle('');
                        setDraft([emptyQuestion()]);
                        edit(false);
                        sets.reload();
                      })
                    }
                  />
                </>
              )}
              {capabilities.data?.available && (
                <Button
                  label="Tạo bộ câu hỏi bằng AI"
                  secondary
                  loading={action.busy}
                  onPress={() =>
                    void action.run(async () => {
                      await api(prefix + '/assessments/generate', {
                        method: 'POST',
                        token,
                        body: {},
                        timeoutMs: 55000,
                      });
                      sets.reload();
                    })
                  }
                />
              )}
            </Section>
          )}
          {target !== 'create' && (
            <Section title="Lượt làm gần đây">
              <Pending {...history} />
              {history.data?.length === 0 && <Copy>Bạn chưa làm bộ câu hỏi nào của bài này.</Copy>}
              {history.data?.map((r) => (
                <Button
                  key={r.id}
                  label={r.finishedAt ? `Xem kết quả lượt ${r.id} · ${r.score}/100` : `Tiếp tục lượt ${r.id}`}
                  secondary
                  disabled={action.busy}
                  onPress={() => void action.run(() => open(r))}
                />
              ))}
            </Section>
          )}
        </>
      )}
      {footer}
    </LearningScreen>
  );
}
