import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { DiscoveryRow } from '@/ui/DiscoveryUI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Copy, Panel, Pending, Section } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import type { Page } from '@/models/learning';
import type { WritingResult, WritingResultItem } from '@/models/writing-reviews';
import { Listen } from '@/ui/PracticeAudio';
import { OfficialWritingReview } from './OfficialWritingReview';

type Skill = 'Writing' | 'Speaking';

export function TeacherResults({ skill }: { skill: Skill }) {
  const [page, setPage] = useState(1);
  const results = useFocusedData<Page<WritingResultItem>>('/' + skill.toLowerCase() + '/results?page=' + page);
  return (
    <LearningScreen title={`Kết quả ${skill}`} back>
      <Pending {...results} />
      {results.data?.items.length === 0 && <Copy>Chưa có kết quả {skill} được gửi.</Copy>}
      {results.data?.items.map(({ attempt, score, publishedAt }) => (
        <DiscoveryRow
          key={attempt.id}
          icon="mail-open-outline"
          title={attempt.lesson.title}
          detail={`${score}/100 · Gửi ngày ${new Date(publishedAt).toLocaleDateString('vi-VN')}`}
          onPress={() => router.push({ pathname: skill === 'Speaking' ? '/speaking-results/[id]' : '/writing-results/[id]', params: { id: attempt.id } })}
        />
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {page > 1 && <Button secondary label="Trang trước" onPress={() => setPage(page - 1)} />}
        {results.data?.hasMore && <Button secondary label="Trang sau" onPress={() => setPage(page + 1)} />}
      </View>
    </LearningScreen>
  );
}

export function TeacherResultDetail({ skill }: { skill: Skill }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const speaking = skill === 'Speaking';
  const path = id ? '/' + skill.toLowerCase() + '/results/' + encodeURIComponent(id) : null;
  const result = useFocusedData<Omit<WritingResult, 'text'> & { text?: string; audioId?: string }>(path);
  return (
    <LearningScreen title={`Kết quả ${skill}`} subtitle={result.data?.attempt.lesson.title} back>
      <Pending {...result} />
      {result.data && (
        <>
          <Panel><OfficialWritingReview review={result.data.review} speaking={speaking} /></Panel>
          <Section title="Bài bạn đã nộp">
            <Panel>
              {speaking ? result.data.audioId
                ? <Listen key={result.data.audioId} audioId={result.data.audioId} />
                : <Copy>Bản ghi không còn khả dụng.</Copy>
                : <Copy selectable>{result.data.text}</Copy>}
            </Panel>
          </Section>
        </>
      )}
    </LearningScreen>
  );
}
