import { router } from 'expo-router';
import type { IconName } from '@/components/DiscoveryUI';

export type JourneySkill = 'reading' | 'listening' | 'speaking' | 'writing';
export type JourneyLesson = {
  id: string; title: string; skill: JourneySkill; minutes: number;
  status: 'locked' | 'available' | 'completed' | 'in_review';
};
export type Milestone = {
  id: string; title: string; description: string; status: 'locked' | 'current' | 'completed';
  lessons: JourneyLesson[];
};
export type Journey = {
  level: string; milestones: Milestone[]; nextLesson: JourneyLesson | null;
  nextLevel: string | null; canAdvance: boolean; masteryScore: number;
};
export const skillDetails: Record<JourneySkill, { label: string; icon: IconName }> = {
  reading: { label: 'Đọc hiểu', icon: 'book-outline' },
  listening: { label: 'Nghe hiểu', icon: 'headset-outline' },
  speaking: { label: 'Luyện nói', icon: 'mic-outline' },
  writing: { label: 'Luyện viết', icon: 'pencil-outline' },
};
export function openJourneyLesson(lesson: JourneyLesson) {
  if (lesson.status !== 'locked') router.push({ pathname: '/practice/[id]', params: { id: lesson.id, from: 'journey', panel: lesson.status === 'available' ? 'practice' : 'history' } });
}
