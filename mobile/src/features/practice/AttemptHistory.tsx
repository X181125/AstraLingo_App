import { WritingResultTools, WritingStudyAids } from './WritingTools';
import { OfficialWritingReview } from '@/features/reviews/OfficialWritingReview';
import { router } from 'expo-router';
import { Answers } from './PracticeQuestions';
import { Copy, Panel, Pending, Section } from '@/ui/Learning';
import { Listen } from '@/ui/PracticeAudio';
import { Button } from '@/ui/UI';
import { ConfirmButton } from '@/ui/ConfirmButton';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import { duration, type AnswerResult, type Feedback } from '@/models/learning';
import type { PracticeSession } from './usePracticeSession';

export function AttemptHistory({ session }: { session: PracticeSession }) {
  const { action, attempts, overview, section, setSection, selected, setSelected, selectAttempt,
    guided, ai, dirty, draftId, recording, objective, official, writing, speaking, transcript,
    audioCues, scoreAttempt, generatingFeedback } = session;
  const auth = useAuth();
  return (
    <Section title="Lịch sử và kết quả">
      <Pending {...attempts} />
      {attempts.data?.length === 0 && <Copy>Chưa có bài làm.</Copy>}
      {(overview || section === 'history' || !selected) &&
        attempts.data?.map((item) => (
          <Panel key={item.id}>
            <Copy>
              {new Date(item.updatedAt).toLocaleString('vi-VN')} ·{' '}
              {item.state === 'DRAFT'
                ? 'Bản nháp'
                : writing || speaking
                  ? item.writingReview || item.speakingReview
                    ? `${(item.writingReview ?? item.speakingReview)?.score}/100 · Chính thức`
                    : item.score != null && speaking ? `${item.score}/100 · AI · Chờ giáo viên chấm` : 'Chờ giáo viên chấm'
                  : item.score == null ? 'Đã nộp, chờ chấm' : `${item.score}/100`}
            </Copy>
            {item.state === 'DRAFT' && dirty && draftId !== item.id ? (
              <ConfirmButton label="Tiếp tục bản nháp" confirm="Bỏ thay đổi chưa lưu và mở bản nháp"
                disabled={action.busy || recording} onConfirm={() => selectAttempt(item)} />
            ) : (
              <Button secondary label={item.state === 'DRAFT' ? 'Tiếp tục bản nháp' : 'Xem bài làm'}
                disabled={action.busy || recording} onPress={() => selectAttempt(item)} />
            )}
            {!objective && item.state !== 'DRAFT' && (
              <Button
                secondary
                label={writing ? 'Viết lại từ bài này' : 'Luyện lại từ bản ghi này'}
                icon="copy-outline"
                disabled={action.busy || recording}
                onPress={() =>
                  void action.run(async () => {
                    await api(
                      `/${writing ? 'writing' : 'speaking'}-submissions/${item.publicId}/reopen-as-draft`,
                      { token: auth.token, method: 'POST' },
                    );
                    attempts.reload();
                    action.setSuccess('Đã tạo bản nháp để luyện lại.');
                  })
                }
              />
            )}
          </Panel>
        ))}
      {selected && selected.state !== 'DRAFT' && (
        <Panel>
          {(writing || speaking) && (official
            ? <OfficialWritingReview review={official} speaking={speaking} />
            : <Copy>Bài đã vào hàng chờ chấm. Kết quả sẽ xuất hiện trong Hồ sơ → Kết quả {speaking ? 'Speaking' : 'Writing'}.</Copy>)}
          {!!selected.response.text && <Copy selectable>{selected.response.text}</Copy>}
          {!!selected.response.audioId && (
            <Listen key={selected.id} audioId={selected.response.audioId}
              body={selected.response.transcript || transcript?.map((line) => line.text).join('\n')}
              transcript={transcript} feedbackCues={audioCues} />
          )}
          {selected.response.audioId && ai.data?.available && (
            <Button
              label="Tạo transcript bản ghi"
              secondary
              loading={action.busy}
              onPress={() =>
                void action.run(async () => {
                  const result = await api<{
                    transcript: string;
                    segments: { startSec: number; endSec: number; text: string }[];
                  }>(`/speaking-attempts/${selected.publicId}/transcript-segments/generate`, {
                    token: auth.token,
                    method: 'POST',
                    timeoutMs: 55000,
                  });
                  setSelected(current => current?.id === selected.id
                    ? { ...current, response: { ...current.response, ...result } }
                    : current);
                  attempts.reload();
                  if (!result.segments.length)
                    action.setSuccess('Không nhận diện được lời nói trong bản ghi.');
                })
              }
            />
          )}
          {generatingFeedback && speaking && <Copy>AI đang nghe và chấm bản ghi…</Copy>}
          {selected.state === 'SUBMITTED' && !generatingFeedback &&
            (ai.data?.available ? (
              <Button
                label="Chấm và nhận phản hồi AI"
                loading={action.busy}
                onPress={() => void action.run(() => scoreAttempt(selected.id))}
              />
            ) : !official && (
              <Copy>Chấm thử bằng AI chưa khả dụng. Giáo viên vẫn có thể chấm bài.</Copy>
            ))}
          {selected.feedback &&
            ('details' in selected.feedback ? (
              <Answers result={selected.feedback as AnswerResult} />
            ) : (
              <FeedbackView feedback={selected.feedback} showSegments={!selected.response.audioId} />
            ))}
          {writing && selected.state === 'COMPLETED' && ai.data?.available && (
            <>
              <WritingResultTools key={selected.id} submissionId={selected.publicId} />
              <WritingStudyAids key={selected.id + ':practice'} submissionId={selected.publicId} />
            </>
          )}
        </Panel>
      )}
      {guided && section === 'result' && <Button label="Về lộ trình của tôi" icon="trail-sign-outline" onPress={() => router.replace('/study')} />}
      {section === 'result' && selected && (
        <Button secondary label="Xem tất cả lượt làm" onPress={() => setSection('history')} />
      )}
    </Section>
  );
}

function FeedbackView({ feedback, showSegments }: { feedback: Feedback; showSegments: boolean }) {
  return (
    <Section title={`Phản hồi AI · ${feedback.score}/100`}>
      {feedback.criteria.map((item, i) => (
        <Panel key={i}>
          <Copy>
            {item.name} · {item.score}/100
          </Copy>
          <Copy>{item.comment}</Copy>
        </Panel>
      ))}
      {!!feedback.strengths.length && (
        <Copy>
          Điểm mạnh{'\n'}
          {feedback.strengths.join('\n')}
        </Copy>
      )}
      {!!feedback.improvements.length && (
        <Copy>
          Cần cải thiện{'\n'}
          {feedback.improvements.join('\n')}
        </Copy>
      )}
      {showSegments && feedback.segments.map((item, i) => (
        <Copy key={i}>
          {duration(item.second)} · {item.comment}
        </Copy>
      ))}
    </Section>
  );
}
