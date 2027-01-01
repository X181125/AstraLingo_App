import { View } from 'react-native';
import { Text } from '@/ui/typography';
import { useAppColors } from '@/ui/theme';
import { useState } from 'react';
import { useAction } from '@/core/useAction';
import { Section, Panel, Copy, Input, Choice, ActionNotice } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { ConfirmButton } from '@/ui/ConfirmButton';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';
import type { AssessmentSession, Question, Selection, Result } from './useAssessmentRun';

export function AssessmentAttempt({ session }: { session: AssessmentSession }) {
  const { run, result, choices, setChoices, closeRun, saveFailed, discard, submit,
    action, group, capabilities } = session;
  const c = useAppColors();
  if (!run) return null;
  return (
    <Section
      title={
        result
          ? `${result.correctCount}/${result.totalGradable} câu đúng · ${result.score}/100`
          : 'Làm bài'
      }
    >
      {result ? (
        <Panel>
          <View style={{ alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View
              style={{
                width: 105,
                height: 105,
                borderRadius: 53,
                borderWidth: 7,
                borderColor: c.purple,
                backgroundColor: c.lavender,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 34, fontWeight: '700', color: c.purpleDark }}>
                {result.score}
              </Text>
              <Text style={{ color: c.muted }}>/ 100</Text>
            </View>
            <Copy>
              {result.correctCount} correct · {Math.max(result.totalGradable - result.correctCount, 0)}{' '}
              incorrect
            </Copy>
          </View>
        </Panel>
      ) : (
        <Panel>
          <Copy>
            {Object.values(choices).filter(a => a.selectedOptionId != null || a.answerText?.trim()).length} / {run.questions.length} answered
          </Copy>
        </Panel>
      )}
      {result && group === 'listening' && capabilities.data?.available && (
        <ListeningAnalysis key={run.id} attemptId={run.id} />
      )}
      {run.questions.map((q, index) => (
        <Panel key={q.id}>
          <Copy>
            {index + 1}. {q.questionText}
          </Copy>
          {result ? (
            <QuestionReview question={q} answer={choices[q.id]}
              grade={result.questions.find(x => x.questionId === q.id)} />
          ) : ['MCQ', 'TF'].includes(q.questionType) ? (
            q.options.map((o) => (
              <Choice
                key={o.id}
                label={o.optionText}
                disabled={action.busy}
                selected={choices[q.id]?.selectedOptionId === o.id}
                onPress={() =>
                  setChoices((prev) => ({
                    ...prev,
                    [q.id]: { questionId: q.id, selectedOptionId: o.id },
                  }))
                }
              />
            ))
          ) : (
            <Input
              label="Câu trả lời"
              editable={!action.busy}
              maxLength={500}
              value={choices[q.id]?.answerText ?? ''}
              onChangeText={(answerText) =>
                setChoices((prev) => ({ ...prev, [q.id]: { questionId: q.id, answerText } }))
              }
            />
          )}
        </Panel>
      ))}
      {!result && (
        <Button
          label="Nộp bộ câu hỏi"
          loading={action.busy}
          onPress={() =>
            void action.run(submit)
          }
        />
      )}
      <Button
        label="Về danh sách bộ câu hỏi"
        secondary
        disabled={action.busy}
        onPress={closeRun}
      />
      {saveFailed && !result && (
        <ConfirmButton label="Thoát không lưu" confirm="Bỏ thay đổi và thoát" disabled={action.busy}
          onConfirm={discard} />
      )}
    </Section>
  );
}

function QuestionReview({ question, answer, grade }: {
  question: Question; answer?: Selection; grade?: Result['questions'][number];
}) {
  const selected = question.options.find(option => option.id === answer?.selectedOptionId)?.optionText
    ?? answer?.answerText?.trim();
  const correct = question.options.filter(option => grade?.correctOptionIds?.includes(option.id));
  return <>
    <Copy>{grade?.isCorrect ? 'Đúng' : 'Chưa đúng'} · {selected || 'Chưa trả lời'}</Copy>
    {!grade?.isCorrect && !!correct.length && <Copy>Đáp án: {correct.map(option => option.optionText).join(', ')}</Copy>}
    {!!grade?.explanation && <Copy>{grade.explanation}</Copy>}
  </>;
}

function ListeningAnalysis({ attemptId }: { attemptId: number }) {
  const { token } = useAuth();
  const action = useAction();
  const [feedback, setFeedback] = useState('');
  return (
    <Panel>
      <Button
        label="Phân tích điểm yếu bài nghe"
        secondary
        loading={action.busy}
        onPress={() =>
          void action.run(async () => {
            const result = await api<{ text: string }>(`/listening-attempts/${attemptId}/weakness-analysis`, {
              method: 'POST',
              token,
              timeoutMs: 55_000,
            });
            setFeedback(result.text);
          })
        }
      />
      <ActionNotice action={action} />
      {!!feedback && <Copy selectable>{feedback}</Copy>}
    </Panel>
  );
}
