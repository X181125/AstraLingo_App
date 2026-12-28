import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { ActionNotice, Copy, Panel, Pending } from '@/ui/Learning';
import { LessonLibrary } from '@/features/practice/LessonLibrary';
import { MilestoneCard } from './MilestoneCard';
import { Button } from '@/ui/UI';
import { skills, type Skill } from '@/models/learning';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import { useJourney } from './useJourney';
import type { Journey } from './journey';

export default function Study() {
  const { skill, view } = useLocalSearchParams<{ skill?: Skill; view?: string }>();
  if (view || (skill && skills.includes(skill))) return <LessonLibrary mine={view === 'mine'} initialSkill={skill} />;
  return <LearningPath />;
}

function LearningPath() {
  const { token } = useAuth();
  const journey = useJourney();
  const action = useAction();
  const path = journey.data;
  async function advance() {
    if (!path?.canAdvance) return;
    try {
      await api<Journey>('/journey/advance', { token, method: 'POST', body: { level: path.level } });
    } finally {
      journey.reload();
    }
  }
  return (
    <LearningScreen title="Lộ trình của tôi" subtitle={path && `Tiếng Anh · Trình độ ${path.level}`}>
      <Pending {...journey} />
      {path && <Copy>Đạt {path.masteryScore}/100 ở mỗi bài để mở chặng kế tiếp. Phần Nói và Viết dùng điểm giáo viên gửi.</Copy>}
      {path?.milestones.map((milestone, index) => <MilestoneCard key={milestone.id} milestone={milestone} index={index} />)}
      {path && (!path.nextLesson || path.canAdvance) && (
        <Panel>
          <Copy>{path.canAdvance ? 'Bạn đã đạt tất cả bài ở trình độ này.' :
            path.milestones.some((m) => m.lessons.some((l) => l.status === 'in_review'))
              ? 'Giáo viên đang chấm bài. Tiến độ sẽ cập nhật khi có điểm chính thức.'
              : path.milestones.length > 0 && path.milestones.every((m) => m.status === 'completed')
                ? 'Bạn đã hoàn thành toàn bộ lộ trình. Các bài vẫn mở để ôn lại.'
                : 'Hiện chưa có bài phù hợp với trình độ của bạn.'}</Copy>
          {path.canAdvance && !!path.nextLevel && <Button label={`Bắt đầu ${path.nextLevel}`} loading={action.busy} onPress={() => void action.run(advance)} />}
          <ActionNotice action={action} />
        </Panel>
      )}
      <Button secondary label="Công cụ luyện tập" icon="grid-outline" onPress={() => router.push('/study/tools')} />
    </LearningScreen>
  );
}
