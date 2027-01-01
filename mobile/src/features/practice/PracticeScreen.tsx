import { LanguageCoach } from './LanguageCoach';
import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { useAppColors } from '@/ui/theme';
import { Questions } from './PracticeQuestions';
import { ActionNotice, Choices, Copy, Highlighted, Input, Panel, Pending, Section } from '@/ui/Learning';
import { Listen } from '@/ui/PracticeAudio';
import { Button } from '@/ui/UI';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import { skillName, type Practice, type StudyLesson } from '@/models/learning';
import { usePracticeSession } from './usePracticeSession';
import { SubmissionEditor } from './SubmissionEditor';
import { AttemptHistory } from './AttemptHistory';
import { PracticeNotes } from './PracticeNotes';

export default function PracticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const path = id && `/study/lessons/${encodeURIComponent(id)}`;
  const lesson = useFocusedData<Practice>(path || null);
  return (
    <LearningScreen
      title={lesson.data?.title ?? 'Bài luyện'}
      subtitle={lesson.data && skillName[lesson.data.contentType]}
      back
    >
      <Pending {...lesson} />
      {lesson.data && path && <PracticeContent key={id} lesson={lesson.data} path={path} />}
    </LearningScreen>
  );
}

export function PracticeContent({
  lesson,
  path,
  initialPanel,
  attemptId,
}: {
  lesson: Practice;
  path: string;
  initialPanel?: string;
  attemptId?: string;
}) {
  const session = usePracticeSession(lesson, path, initialPanel, attemptId);
  const { action, ai, section, setSection, guided, overview, recording, objective,
    writing, published, owned, highlights, submitAnswers } = session;
  const auth = useAuth();
  const [answers, setAnswers] = useState<number[]>([]);
  const [reason, setReason] = useState('');
  const c = useAppColors();
  const [report, setReport] = useState(false);

  return (
    <>
      <ActionNotice action={action} />
      {!initialPanel && !guided && (
        <Choices
          values={
            objective ? ['overview', 'practice', 'history', 'notes'] : ['overview', 'practice', 'history']
          }
          value={section === 'result' ? 'history' : section}
          label={(s) =>
            ({ overview: 'Toàn bài', practice: 'Làm bài', history: 'Lịch sử', notes: 'Ghi chú' })[s] ?? s
          }
          disabled={action.busy || recording}
          onChange={setSection}
        />
      )}
      {(overview || section === 'practice') && (
        <Section
          title={
            objective ? (lesson.contentType === 'READING' ? 'Bài đọc' : 'Âm thanh và transcript') : 'Đề bài'
          }
        >
          {lesson.contentType === 'LISTENING' ? (
            <Listen
              body={lesson.body}
              transcript={lesson.transcript}
              audioId={lesson.audioId}
              audioUrl={lesson.audioUrl}
              highlights={highlights}
            />
          ) : (
            <Panel>
              <Copy selectable>
                <Highlighted text={lesson.body} quotes={highlights} />
              </Copy>
            </Panel>
          )}
        </Section>
      )}
      {overview && ai.data?.available && (writing || lesson.contentType === 'LISTENING') && (
        <LanguageCoach kind={writing ? 'writing' : 'listening'} id={lesson.publicId} />
      )}
      {!published && (
        <Panel>
          <Copy>
            Bản xem trước của bài {lesson.status === 'DRAFT' ? 'nháp' : 'đã lưu trữ'}. Xuất bản để nhận bài
            làm.
          </Copy>
        </Panel>
      )}
      {!guided && (overview || section === 'practice') && objective && published && (
        <Button
          label="Các bộ câu hỏi và lượt làm"
          icon="albums-outline"
          secondary
          onPress={() =>
            router.push({
              pathname: '/practice/assessments',
              params: { id: String(lesson.publicId), kind: lesson.contentType.toLowerCase() },
            })
          }
        />
      )}
      {(overview || section === 'practice') && objective && published && lesson.questions.length > 0 && (
        <Section title="Bài đánh giá">
          <Questions questions={lesson.questions} selections={answers} onChange={setAnswers} disabled={action.busy} />
          <Button
            label="Nộp đáp án"
            loading={action.busy}
            disabled={guided && !lesson.questions.every((_, index) => (answers[index] ?? -1) >= 0)}
            onPress={() =>
              void action.run(() => submitAnswers(answers))
            }
          />
        </Section>
      )}
      {(overview || section === 'practice') && !objective && published && (
        <SubmissionEditor lesson={lesson} session={session} />
      )}
      {(overview || ['history', 'review', 'result', 'submission'].includes(section)) && (
        <AttemptHistory session={session} />
      )}
      {objective && <PracticeNotes session={session} path={path} />}
      {overview && (
        <View style={{ gap: 10, borderTopWidth: 1, borderColor: c.border, paddingTop: 16 }}>
          {owned && (
            <Button
              label="Chỉnh sửa bài"
              secondary
              onPress={() => router.push({ pathname: '/practice/editor', params: { id: lesson.id } })}
            />
          )}
          <Button
            label="Sao chép làm bài của tôi"
            secondary
            disabled={action.busy}
            onPress={() =>
              void action.run(async () => {
                const item = await api<StudyLesson>(path + '/clone', { token: auth.token, method: 'POST' });
                router.push({ pathname: '/practice/editor', params: { id: item.id } });
              })
            }
          />
          {lesson.ownerId && !owned && lesson.isPublic && (
            <>
              <Button
                label={report ? 'Đóng báo cáo' : 'Báo cáo nội dung'}
                secondary
                onPress={() => setReport((value) => !value)}
              />
              {report && (
                <>
                  <Input
                    label="Lý do báo cáo"
                    multiline
                    value={reason}
                    onChangeText={setReason}
                    maxLength={500}
                  />
                  <Button
                    label="Gửi báo cáo"
                    loading={action.busy}
                    disabled={reason.trim().length < 5}
                    onPress={() =>
                      void action.run(async () => {
                        await api(path + '/report', { token: auth.token, method: 'POST', body: { reason } });
                        setReport(false);
                        setReason('');
                        action.setSuccess('Đã lưu báo cáo.');
                      })
                    }
                  />
                </>
              )}
            </>
          )}
          <ActionNotice action={action} />
        </View>
      )}
    </>
  );
}
