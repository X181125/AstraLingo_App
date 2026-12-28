import { router } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { Copy, Section, Panel } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { useAuth } from '@/core/auth';
export default function Information() {
  const { user } = useAuth();
  return (
    <LearningScreen title="Personal Information" back>
      <Section title="Account">
        <Panel>
          <Copy>{user?.name}</Copy>
          <Copy>{user?.email}</Copy>
        </Panel>
      </Section>
      <Section title="Learning profile">
        <Panel>
          <Copy>English · {user?.level}</Copy>
        </Panel>
      </Section>
      <Button label="Edit profile" onPress={() => router.push('/settings')} />
    </LearningScreen>
  );
}
