import { Ionicons } from '@expo/vector-icons';
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from './typography';
import { heading, useAppColors } from '@/src/theme';
import { openJourneyLesson, skillDetails, type Milestone } from '@/src/journey';

export function MilestoneCard({ milestone, index }: { milestone: Milestone; index: number }) {
  const c = useAppColors();
  const locked = milestone.status === 'locked';
  const count = milestone.lessons.filter((lesson) => lesson.status === 'completed').length;
  return (
    <View style={[s.card, { backgroundColor: c.white, borderColor: c.border }]}>
      <View style={s.row}>
        <Text style={[s.kicker, { color: c.purpleDark }]}>Chặng {index + 1}  ·  {count}/{milestone.lessons.length} bài</Text>
        {locked && <Ionicons name="lock-closed-outline" size={20} color={c.muted} />}
      </View>
      <Text accessibilityRole="header" style={[s.title, { color: c.ink }]}>{milestone.title}</Text>
      <Text style={{ color: c.muted, lineHeight: 21 }}>{locked ? 'Mở sau khi đạt chặng trước.' : milestone.description}</Text>
      {!locked && milestone.lessons.map((lesson) => {
        const skill = skillDetails[lesson.skill];
        const status = lesson.status;
        const stateLabel = status === 'in_review' ? 'Chờ giáo viên chấm' : status === 'completed' ? 'Đã đạt' : status === 'locked' ? 'Chưa mở' : 'Vào bài';
        return (
          <Pressable key={lesson.id} accessibilityRole="button" disabled={status === 'locked'}
            accessibilityLabel={`${skill.label} · ${lesson.title} · ${stateLabel}`}
            onPress={() => openJourneyLesson(lesson)} style={({ pressed }) => [s.lesson, { borderColor: c.border, opacity: pressed ? .7 : 1 }]}>
            <View style={[s.icon, { backgroundColor: c.lavender }]}>
              <Ionicons name={skill.icon} color={c.purpleDark} size={20} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: c.muted, fontSize: 12 }}>{skill.label}  ·  {lesson.minutes} phút</Text>
              <Text style={{ color: c.ink, fontFamily: heading, fontSize: 16 }}>{lesson.title}</Text>
              {status !== 'available' && <Text style={{ color: c.muted }}>{stateLabel}</Text>}
            </View>
            <Ionicons name={status === 'completed' ? 'checkmark-circle' : status === 'in_review' ? 'time-outline' : 'chevron-forward'} size={20} color={status === 'completed' ? c.green : c.purpleDark} />
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 18, gap: 8, borderWidth: 1, borderRadius: 20 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  kicker: { flex: 1, fontWeight: '700', fontSize: 13 },
  title: { fontFamily: heading, fontSize: 22 },
  lesson: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingBottom: 5 },
  icon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
});
