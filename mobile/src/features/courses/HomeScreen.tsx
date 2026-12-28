import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { Pending } from '@/ui/Learning';
import { DiscoveryRow } from '@/ui/DiscoveryUI';
import { HomeHeader, JourneyOverview } from '@/features/journey/JourneyOverview';
import { useAuth } from '@/core/auth';
import { useJourney } from '@/features/journey/useJourney';

export default function Home() {
  const { user } = useAuth();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const journey = useJourney();
  if (focus === 'search') return <Redirect href="/home/search" />;
  return (
    <LearningScreen title="">
      <HomeHeader name={user?.name.trim().split(/\s+/).at(-1) || 'bạn'} />
      <Pending {...journey} />
      {journey.data && <JourneyOverview journey={journey.data} />}
      <DiscoveryRow title="Lộ trình của tôi" icon="trail-sign-outline" onPress={() => router.push('/study')} />
      <DiscoveryRow title="Tìm bài luyện tiếng Anh" icon="search-outline" onPress={() =>
        router.push({ pathname: '/home/search', params: { scope: 'lessons' } })} />
      <DiscoveryRow title="Khóa học theo kỹ năng" icon="library-outline" onPress={() => router.push('/home/category')} />
    </LearningScreen>
  );
}
