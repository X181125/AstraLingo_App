import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@/ui/typography';
import { Button } from '@/ui/UI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAppColors } from '@/ui/theme';
import { Choice, Copy, Input, Panel, Section } from '@/ui/Learning';
import { Listen } from '@/ui/PracticeAudio';
import { SpeakingSample } from './SpeakingSample';
import { useAuth } from '@/core/auth';
import { restoreAnswers, storeAnswers } from './placement-draft';
import { stimulusGroups, submitPlacement, type Answers, type Placement, type PlacementResult } from './placement';

export function PlacementExam({ test, userId, onComplete }: {
  test: Placement; userId: string; onComplete: (result: PlacementResult) => void;
}) {
  const { token } = useAuth();
  const c = useAppColors();
  const groups = useMemo(() => stimulusGroups(test.questions), [test.questions]);
  const [answers, setAnswers] = useState<Answers>({});
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState(-1);
  const [text, setText] = useState('');
  const [speakingBusy, setSpeakingBusy] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const saves = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    void restoreAnswers(userId, test).then(saved => {
      if (active) { setAnswers(saved); setReady(true); }
    });
    return () => { active = false; };
  }, [userId, test.version]);
  function save(next: Answers | null) {
    saves.current = saves.current.then(() => storeAnswers(userId, test, next))
      .then(() => setSaveFailed(false), () => setSaveFailed(true));
  }
  function choose(id: string, option: number) {
    const updated = { ...answers, [id]: option };
    setAnswers(updated);
    save(updated);
  }
  async function submit(audioId?: string) {
    const result = await submitPlacement(token, test.version, answers, text, audioId);
    save(null);
    onComplete(result);
  }
  const group = groups[page];
  const stimulus = group?.[0];
  const writing = page === groups.length;
  const title = page < 0 ? 'Kiểm tra đầu vào' : group ? stimulus.skill === 'READING' ? 'Đọc hiểu' : 'Nghe hiểu' : writing ? 'Viết' : 'Nói';
  return <LearningScreen key={page} title={title} back
    onBack={page < 0 ? undefined : () => { if (!speakingBusy) setPage(page - 1); }}>
    {saveFailed && <Copy>Chưa lưu được lựa chọn trên thiết bị. Giữ bài kiểm tra mở cho đến khi nộp.</Copy>}
    {!ready ? <ActivityIndicator color={c.purple} /> : page < 0 ? <>
      <Panel>
        <Section title="Tìm mốc bắt đầu">
          <Copy>Làm {test.questions.length} câu đọc và nghe, viết một đoạn ngắn rồi ghi âm một câu trả lời bằng tiếng Anh.</Copy>
          <Copy>Bạn sẽ nhận gợi ý lộ trình A1–B2 ngay khi nộp. Giáo viên sẽ đọc bài viết và nghe bản ghi để đánh giá thêm.</Copy>
        </Section>
      </Panel>
      <Copy>Chuẩn bị tai nghe và một nơi yên tĩnh. Bạn có thể bổ sung bản ghi sau nếu chưa tiện nói.</Copy>
      <Button label={Object.keys(answers).length ? 'Tiếp tục bài đang làm' : 'Bắt đầu kiểm tra'} icon="arrow-forward"
        onPress={() => {
          const next = groups.findIndex(items => items.some(q => answers[q.id] === undefined));
          setPage(next < 0 ? groups.length : next);
        }} />
    </> : <>
      <View style={{ gap: 7 }}>
        <Text style={{ color: c.muted }}>Phần {page + 1} / {groups.length + 2}</Text>
        <View style={{ height: 6, borderRadius: 4, backgroundColor: c.border }}>
          <View style={{ width: `${100 * (page + 1) / (groups.length + 2)}%`, height: 6, borderRadius: 4, backgroundColor: c.purple }} />
        </View>
      </View>
      {group && <>
        {stimulus.passage && <Panel><Copy selectable>{stimulus.passage}</Copy></Panel>}
        {stimulus.audioUrl && <Listen audioUrl={stimulus.audioUrl} />}
        {group.map(q => <Section title={q.text} key={q.id}>
          {q.options.map((option, index) => <Choice key={option} label={option} selected={answers[q.id] === index}
            onPress={() => choose(q.id, index)} />)}
        </Section>)}
        <Button label="Tiếp tục" icon="arrow-forward" disabled={group.some(q => answers[q.id] === undefined)}
          onPress={() => setPage(page + 1)} />
      </>}
      {writing && <>
        <Panel><Copy>{test.writingPrompt}</Copy></Panel>
        <Input label="Bài viết của bạn" multiline maxLength={5000} value={text} onChangeText={setText}
          autoCorrect={false} placeholder="Write your response in English…" />
        <Copy>Viết ít nhất 10 ký tự. Giữ màn hình bài kiểm tra mở cho đến khi nộp để giữ bài viết của bạn.</Copy>
        <Button label="Tiếp tục sang phần Nói" icon="mic-outline" disabled={text.trim().length < 10}
          onPress={() => setPage(page + 1)} />
      </>}
      {page === groups.length + 1 && <SpeakingSample prompt={test.speakingPrompt}
        onBusyChange={setSpeakingBusy} onSubmit={submit} onDefer={() => submit()} />}
      <Button secondary label="Quay lại phần trước" disabled={speakingBusy} onPress={() => setPage(page - 1)} />
    </>}
  </LearningScreen>;
}
