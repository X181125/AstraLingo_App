import { router } from 'expo-router';
import { DiscoveryRow, skillVisuals, type IconName } from '@/ui/DiscoveryUI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Copy, Pending, Section } from '@/ui/Learning';
import type { Category } from '@/models/types';

const visuals: Record<string, { icon: IconName; background?: string; ink?: string }> = {
  reading: skillVisuals.READING,
  listening: skillVisuals.LISTENING,
  speaking: skillVisuals.SPEAKING,
  writing: skillVisuals.WRITING,
};

export default function Categories() {
  const categories = useFocusedData<Category[]>('/me/categories');
  return (
    <LearningScreen title="Categories" back>
      <Section title="Khóa học theo kỹ năng">
        <Pending {...categories} />
        {!categories.loading && categories.data?.length === 0 && <Copy>Chưa có danh mục.</Copy>}
        {categories.data?.map((category) => (
          <DiscoveryRow
            key={category.id}
            {...(visuals[category.id] ?? { icon: 'library-outline' })}
            title={category.name}
            detail={category._count ? `${category._count.courses} khóa học` : undefined}
            onPress={() => router.push({ pathname: '/home/search', params: { category: category.id, label: category.name } })}
          />
        ))}
      </Section>
      <Section title="Luyện thi và kiểm tra">
        <DiscoveryRow title="Online Exam" icon="document-text-outline" onPress={() => router.push('/study/exam')} />
        <DiscoveryRow title="Mini Quiz" icon="flash-outline" onPress={() => router.push('/study/quiz')} />
      </Section>
    </LearningScreen>
  );
}
