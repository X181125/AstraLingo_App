import { router } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { StudyProgress } from './StudyProgress';
import { Button } from '@/ui/UI';
export default function Plan() {
  return (
    <LearningScreen title="Study Plan" back>
      <StudyProgress />
      <Button label="Learning goals" onPress={() => router.push('/onboarding')} />
    </LearningScreen>
  );
}
