import { router, useLocalSearchParams } from 'expo-router';
import { useFocusedData } from '@/core/useFocusedData';
import type { Practice } from '@/models/learning';
import { LearningScreen } from '@/ui/LearningScreen';
import { Copy, Panel, Pending } from '@/ui/Learning';
import { Button } from '@/ui/UI';

export function PracticeSetScreen({ skill }: { skill: 'reading' | 'listening' }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useFocusedData<Practice>('/study/lessons/' + encodeURIComponent(id));
  return (
    <LearningScreen title={skill === 'reading' ? 'Reading Set' : 'Listening Set'} back>
      <Pending {...result} />
      {result.data && (
        <Panel>
          <Copy>{result.data.title}</Copy>
          <Copy>{result.data.preview}</Copy>
          <Button label="Start Session" onPress={() => router.push(`/study/content/${skill}/${id}`)} />
        </Panel>
      )}
    </LearningScreen>
  );
}
