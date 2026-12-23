import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen, Panel, Copy, Pending, useFocusedData } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import type { Practice } from '@/models/learning';
export default function SetDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useFocusedData<Practice>('/study/lessons/' + encodeURIComponent(id));
  return (
    <LearningScreen title="Listening Set" back>
      <Pending {...result} />
      {result.data && (
        <Panel>
          <Copy>{result.data.title}</Copy>
          <Copy>{result.data.preview}</Copy>
          <Button label="Start Session" onPress={() => router.push('/study/content/listening/' + id)} />
        </Panel>
      )}
    </LearningScreen>
  );
}
