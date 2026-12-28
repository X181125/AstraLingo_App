import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/ui/typography';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Course } from '@/models/types';
import { heading, useAppColors } from '@/ui/theme';
import { Artwork } from '@/ui/Artwork';

export function CourseCard({ course }: { course: Course }) {
  const c = useAppColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem khóa học ${course.title}`}
      onPress={() => router.push(`/course/${course.id}`)}
      style={({ pressed }) => [
        s.card,
        { borderColor: c.border, backgroundColor: pressed ? c.lavender : c.white },
      ]}
    >
      <View style={[s.cover, { backgroundColor: course.accent }]} pointerEvents="none">
        <Artwork kind={course.illustration} size={77} />
      </View>
      <View style={s.details}>
        <View style={s.body}>
          <Text style={[s.category, { color: c.purpleDark }]}>
            {course.category.name} · {course.level}
          </Text>
          <Text style={[s.title, { color: c.ink }]} numberOfLines={2}>
            {course.title}
          </Text>
          <Text style={[s.meta, { color: c.muted }]}>
            {course.lessonsCount} bài · {course.minutes} phút
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.purple} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 96,
    padding: 12,
    gap: 12,
    borderRadius: 19,
    borderWidth: 1,
  },
  cover: {
    width: 72,
    height: 72,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  details: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 8 },
  body: { flex: 1, minWidth: 0, gap: 3, paddingVertical: 2 },
  category: { fontSize: 11, fontWeight: '700' },
  title: { fontFamily: heading, fontSize: 17, lineHeight: 21 },
  meta: { fontSize: 12, lineHeight: 16 },
});
