import { useState } from 'react';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { Panel, Copy, Input, Pending, ActionNotice } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';

type SetQuestion = {
  id: number;
  questionType: string;
  questionText: string;
  explanation?: string | null;
  answerText?: string;
  options: { id: number; optionText: string; isCorrect?: boolean }[];
};
export function SetDetail({
  id,
  lessonId,
  group,
  editAllowed,
  editMode,
}: {
  id: string;
  lessonId: string;
  group: string;
  editAllowed: boolean;
  editMode: boolean;
}) {
  const path = '/' + group + '-assessments/' + id,
    { token } = useAuth(),
    action = useAction();
  const data = useFocusedData<{
    title: string;
    questions: SetQuestion[];
    passageId: number;
    audioId: number;
  }>(path);
  const [draft, setDraft] = useState<SetQuestion[]>(),
    [title, setTitle] = useState<string>();
  const row = data.data,
    rows = draft ?? row?.questions ?? [],
    editing = editMode && editAllowed;
  if (row && String(row.passageId ?? row.audioId) !== lessonId)
    return (
      <LearningScreen title="Assessment" back>
        <Copy>This set belongs to another lesson.</Copy>
      </LearningScreen>
    );
  function change(index: number, patch: Partial<SetQuestion>) {
    setDraft(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }
  return (
    <LearningScreen title={editMode ? 'Edit Assessment' : 'Assessment Detail'} subtitle={row?.title} back>
      <Pending {...data} />
      <ActionNotice action={action} />
      {editMode && !editAllowed && <Copy>Only the author can edit this set.</Copy>}
      {editing && <Input editable={!action.busy} maxLength={120} label="Title" value={title ?? row?.title ?? ''} onChangeText={setTitle} />}
      {rows.map((q, i) => (
        <Panel key={q.id}>
          {editing ? (
            <Input
              label={'Question ' + (i + 1)}
              editable={!action.busy} maxLength={1000}
              value={q.questionText}
              onChangeText={(questionText) => change(i, { questionText })}
            />
          ) : (
            <Copy>
              {i + 1}. {q.questionText}
            </Copy>
          )}
          {q.options.map((o, j) =>
            editing ? (
              <Input
                key={o.id}
                label={'Option ' + (j + 1) + (o.isCorrect ? ' · correct' : '')}
                editable={!action.busy} maxLength={500}
                value={o.optionText}
                onChangeText={(optionText) =>
                  change(i, { options: q.options.map((v, k) => (j === k ? { ...v, optionText } : v)) })
                }
              />
            ) : (
              <Copy key={o.id}>{o.optionText}</Copy>
            ),
          )}
        </Panel>
      ))}
      {editing && row && (
        <Button
          label="Save changes"
          loading={action.busy}
          onPress={() =>
            void action.run(async () => {
              await api(path, {
                method: 'PATCH',
                token,
                body: {
                  title: title ?? row.title,
                  questions: rows.map((q) => ({
                    ...q,
                    options: q.options.length ? q.options : undefined,
                    answerText: q.answerText ?? undefined,
                  })),
                },
              });
              data.reload();
              action.setSuccess('Saved.');
            })
          }
        />
      )}
    </LearningScreen>
  );
}
