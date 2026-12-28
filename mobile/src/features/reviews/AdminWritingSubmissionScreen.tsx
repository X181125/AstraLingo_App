import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { ActionNotice, Choices, Copy, Input, Panel, Pending, Section } from '@/ui/Learning';
import { placementBands } from '@/features/placement/placement';
import { OfficialWritingReview } from './OfficialWritingReview';
import { Button } from '@/ui/UI';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import type { Feedback } from '@/models/learning';
import type { AdminReview, AdminWritingDetail } from '@/models/writing-reviews';

function reviewCriteria(review: AdminReview | null) {
  const entries = (review?.criteria ?? []).map(item => ({ ...item, score: String(item.score) }));
  const names = ['Đáp ứng đề', 'Mạch lạc', 'Ngữ pháp', 'Từ vựng'];
  const byName = new Map(entries.map(item => [item.name === 'Đáp ứng đề bài' ? names[0] : item.name, item]));
  if (byName.size !== entries.length || [...byName.keys()].some(name => !names.includes(name))) return entries;
  return names.map(name => byName.get(name) ?? { name, score: '', comment: '' });
}

function isScore(value: string) {
  return /^\d{1,3}$/.test(value) && Number(value) <= 100;
}

export default function AdminWritingSubmission() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const allowed = user?.role === 'ADMIN';
  const path = id ? '/admin/writing/' + encodeURIComponent(id) : null;
  const submission = useFocusedData<AdminWritingDetail>(allowed ? path : null);
  return (
    <LearningScreen title="Chấm bài Writing" subtitle={submission.data?.lesson.title} back>
      {allowed ? (
        <>
          <Pending {...submission} />
          {submission.data && path && (
            <ReviewWorkspace key={submission.data.id + ':' + (submission.data.review?.revision ?? 0)}
              path={path} submission={submission.data} reload={submission.reload} />
          )}
        </>
      ) : <Copy>Trang này dành cho quản trị viên.</Copy>}
    </LearningScreen>
  );
}

function ReviewWorkspace({ path, submission, reload }: {
  path: string;
  submission: AdminWritingDetail;
  reload: () => void;
}) {
  const { token } = useAuth();
  const action = useAction();
  const { width, fontScale } = useWindowDimensions();
  const [review, setReview] = useState(submission.review);
  const [ai, setAi] = useState(submission.aiFeedback);
  const [score, setScore] = useState(review ? String(review.score) : '');
  const [comment, setComment] = useState(review?.comment ?? '');
  const [suggestedText, setSuggestedText] = useState(review?.suggestedText ?? '');
  const [criteria, setCriteria] = useState(() => reviewCriteria(review));
  const [placementBand, setPlacementBand] = useState(review?.placementBand ?? null);
  const [confirm, setConfirm] = useState(false);
  const sent = Boolean(review?.publishedAt);
  const incomplete = criteria.some(item => (item.score || item.comment.trim()) && !isScore(item.score));
  const split = width >= 760 && fontScale <= 1.3;

  function useAiFeedback() {
    if (!ai) return;
    setScore(String(ai.score));
    setComment([
      ai.strengths.length ? 'Điểm mạnh\n' + ai.strengths.join('\n') : '',
      ai.improvements.length ? 'Cần cải thiện\n' + ai.improvements.join('\n') : '',
    ].filter(Boolean).join('\n\n').slice(0, 4000));
    if (ai.criteria.length) setCriteria(ai.criteria.map((item, index) => ({
      name: item.name.trim().slice(0, 120) || `Tiêu chí ${index + 1}`,
      score: String(item.score),
      comment: item.comment.slice(0, 500),
    })));
  }

  async function save(publish: boolean) {
    if (!isScore(score) || !comment.trim()) throw new Error('Nhập điểm từ 0 đến 100 và góp ý cho học viên.');
    const filled = criteria.filter((item) => item.score || item.comment.trim());
    if (filled.some((item) => !isScore(item.score))) throw new Error('Nhập điểm từ 0 đến 100 cho tiêu chí đã góp ý.');
    const saved = await api<AdminReview>(path + '/review', {
      token,
      method: 'PUT',
      body: {
        score: Number(score), comment, suggestedText, publish, revision: review?.revision ?? 0,
        ...(submission.isPlacement && placementBand && { placementBand }),
        criteria: filled.map((item) => ({ ...item, score: Number(item.score) })),
      },
    });
    setReview(saved);
    setConfirm(false);
    action.setSuccess(publish ? 'Đã gửi kết quả cho học viên.' : 'Đã lưu nháp phiếu chấm.');
  }

  function editCriterion(index: number, changes: Partial<(typeof criteria)[number]>) {
    setCriteria((previous) => previous.map((item, i) => i === index ? { ...item, ...changes } : item));
  }

  return (
    <>
      <Copy>{submission.studentName} · Nộp {new Date(submission.submittedAt).toLocaleString('vi-VN')}</Copy>
      <View style={{ flexDirection: split ? 'row' : 'column', alignItems: 'stretch', gap: 12 }}>
        <View style={{ flex: split ? 1 : undefined, minWidth: 0, gap: 12 }}>
          {!!submission.assignment && (
            <Section title="Đề bài"><Panel><Copy selectable>{submission.assignment}</Copy></Panel></Section>
          )}
          <Section title="Bài gốc của học viên"><Panel><Copy selectable>{submission.text}</Copy></Panel></Section>
        </View>
        <View style={{ flex: split ? 1 : undefined, minWidth: 0 }}>
          <Section title="Nhận xét tham khảo từ AI">
            {ai ? (
              <Panel>
                <Copy>Điểm AI · {ai.score}/100</Copy>
                {ai.criteria.map((item, index) => (
                  <Copy key={index}>{item.name} · {item.score}/100{'\n'}{item.comment}</Copy>
                ))}
                {ai.strengths.length > 0 && <Copy selectable>Điểm mạnh{'\n'}{ai.strengths.join('\n')}</Copy>}
                {ai.improvements.length > 0 && <Copy selectable>Cần cải thiện{'\n'}{ai.improvements.join('\n')}</Copy>}
                {!sent && <Button secondary label="Chép AI vào phiếu chấm" disabled={action.busy || confirm} onPress={useAiFeedback} />}
              </Panel>
            ) : (
              <Panel>
                <Copy>{submission.available ? 'Tạo nhận xét AI để tham khảo khi chấm.' : 'Bạn có thể chấm thủ công khi dịch vụ AI chưa được cấu hình.'}</Copy>
                {submission.available && !sent && (
                  <Button secondary label="Tạo nhận xét AI" loading={action.busy} disabled={confirm}
                    onPress={() => void action.run(async () => {
                      const result = await api<{ aiFeedback: Feedback }>(path + '/ai-feedback', {
                        token, method: 'POST', timeoutMs: 55_000,
                      });
                      setAi(result.aiFeedback);
                    })} />
                )}
              </Panel>
            )}
          </Section>
        </View>
      </View>
      {review?.publishedAt ? (
        <Panel><OfficialWritingReview review={review} /></Panel>
      ) : (
        <Section title="Phiếu chấm của quản trị">
          {review && <Copy>Lưu nháp lúc {new Date(review.updatedAt).toLocaleString('vi-VN')}</Copy>}
          <Input label="Điểm chính thức trên 100" value={score} onChangeText={(value) => setScore(value.replace(/\D/g, ''))}
            keyboardType="number-pad" maxLength={3} editable={!action.busy && !confirm} />
          {submission.isPlacement && (
            <Section title="Mức đầu vào (bắt buộc khi gửi)">
              <Choices values={placementBands} value={placementBand} onChange={setPlacementBand}
                disabled={action.busy || confirm} />
            </Section>
          )}
          <Input label="Góp ý gửi học viên" value={comment} onChangeText={setComment}
            multiline maxLength={4000} editable={!action.busy && !confirm} />
          <Section title="Điểm theo tiêu chí (tùy chọn)">
            <View style={{ flexDirection: split ? 'row' : 'column', flexWrap: 'wrap', gap: 10 }}>
              {criteria.map((item, index) => (
                <View key={`${item.name}-${index}`} style={{ width: split ? '48%' : '100%' }}>
                  <Panel>
                    <Input label={'Điểm ' + item.name} value={item.score}
                      onChangeText={(value) => editCriterion(index, { score: value.replace(/\D/g, '') })}
                      keyboardType="number-pad" maxLength={3} editable={!action.busy && !confirm} />
                    <Input label={'Góp ý ' + item.name} value={item.comment} maxLength={500} multiline
                      onChangeText={(value) => editCriterion(index, { comment: value })} editable={!action.busy && !confirm} />
                  </Panel>
                </View>
              ))}
            </View>
          </Section>
          <Input label="Bản viết gợi ý (tùy chọn)" value={suggestedText} onChangeText={setSuggestedText}
            multiline maxLength={15000} editable={!action.busy && !confirm} />
          {incomplete && <Copy>Nhập điểm từ 0 đến 100 cho từng tiêu chí đã góp ý.</Copy>}
          {confirm ? (
            <Panel>
              <Copy>Gửi {score}/100{placementBand ? ` · ${placementBand}` : ''} cùng góp ý này cho {submission.studentName}?</Copy>
              <Button label="Xác nhận gửi" loading={action.busy} onPress={() => void action.run(() => save(true))} />
              <Button secondary label="Tiếp tục chỉnh sửa" disabled={action.busy} onPress={() => setConfirm(false)} />
            </Panel>
          ) : (
            <View style={{ flexDirection: split ? 'row' : 'column', gap: 8 }}>
              <Button secondary label="Lưu nháp phiếu chấm" loading={action.busy}
                disabled={incomplete || !isScore(score) || !comment.trim()} onPress={() => void action.run(() => save(false))} />
              <Button label="Gửi kết quả" icon="send-outline"
                disabled={action.busy || incomplete || !isScore(score) || !comment.trim() || (submission.isPlacement && !placementBand)}
                onPress={() => setConfirm(true)} />
            </View>
          )}
        </Section>
      )}
      <ActionNotice action={action} />
      {!!action.error && <Button secondary label="Tải lại bài nộp" onPress={reload} />}
    </>
  );
}
