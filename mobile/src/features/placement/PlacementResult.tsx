import { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text } from '@/ui/typography';
import { Button } from '@/ui/UI';
import { useAppColors } from '@/ui/theme';
import { Copy, Panel, Section } from '@/ui/Learning';
import { SpeakingSample } from './SpeakingSample';
import type { PlacementResult as Result, SampleResult } from './placement';

function reviewedBand(sample: SampleResult) {
  if (sample.status === 'reviewed') return sample.level ?? 'Đã chấm';
  return sample.status === 'pending' ? 'Chờ giáo viên' : 'Chưa nộp';
}

export function PlacementResult({ result, speakingPrompt, fromOnboarding, onAddSpeaking, onRefresh, refreshing }: {
  result: Result;
  speakingPrompt: string;
  fromOnboarding: boolean;
  onAddSpeaking: (id: string) => Promise<void>;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const c = useAppColors();
  const [adding, setAdding] = useState(false);
  const [speakingBusy, setSpeakingBusy] = useState(false);
  const submitting = result.speaking.status === 'missing' && speakingBusy;
  const rows = [
    { title: 'Đọc hiểu', icon: 'book-outline', band: result.reading, below: result.readingBelowA1 },
    { title: 'Nghe hiểu', icon: 'headset-outline', band: result.listening, below: result.listeningBelowA1 },
    { title: 'Viết', icon: 'pencil-outline', band: reviewedBand(result.writing), sample: result.writing },
    { title: 'Nói', icon: 'mic-outline', band: reviewedBand(result.speaking), sample: result.speaking },
  ] as const;
  return <>
    <View style={{ borderRadius: 20, padding: 22, backgroundColor: c.lavender, gap: 4 }}>
      <Text style={{ color: c.purpleDark, fontWeight: '600' }}>Mức khởi đầu gợi ý</Text>
      <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 42, fontWeight: '700' }}>{result.level}</Text>
      <Copy>{result.speaking.status === 'reviewed' && result.writing.status === 'reviewed'
        ? 'Giáo viên đã đánh giá cả bài viết và bài nói của bạn.'
        : 'Bạn có thể bắt đầu học ngay. Mức gợi ý sẽ được cập nhật khi giáo viên chấm bài.'}</Copy>
    </View>
    <Section title="Kết quả từng kỹ năng">
      <Panel>{rows.map(row => <View key={row.title} style={{ gap: 6, paddingVertical: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name={row.icon} color={c.purpleDark} size={21} />
          <Text style={{ flex: 1, color: c.ink, fontSize: 16, fontWeight: '600' }}>{row.title}</Text>
          <Text style={{ color: c.purpleDark, fontWeight: '600' }}>{row.band}</Text>
        </View>
        {'below' in row && row.below && <Copy>Chưa đạt ngưỡng A1. Hãy bắt đầu với các bài A1.</Copy>}
        {'sample' in row && row.sample.status === 'reviewed' && !!row.sample.attemptId &&
          <Button secondary label={`Xem nhận xét phần ${row.title}`} onPress={() => router.push({
            pathname: row.title === 'Nói' ? '/speaking-results/[id]' : '/writing-results/[id]',
            params: { id: row.sample.attemptId! },
          })} />}
      </View>)}</Panel>
    </Section>
    {result.speaking.status === 'missing' && (adding
      ? <Section title="Bổ sung phần Nói"><SpeakingSample prompt={speakingPrompt} onSubmit={onAddSpeaking} onBusyChange={setSpeakingBusy} /></Section>
      : <Button secondary icon="mic-outline" label="Bổ sung phần Nói" onPress={() => setAdding(true)} />)}
    <Button label={fromOnboarding ? 'Tiếp tục thiết lập tài khoản' : 'Vào lộ trình của tôi'} disabled={submitting}
      icon="arrow-forward" onPress={() => router.replace(fromOnboarding ? '/onboarding?placed=1' : '/study')} />
    <Button secondary label="Cập nhật kết quả" disabled={submitting} loading={refreshing} onPress={onRefresh} />
  </>;
}
