import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Artwork } from '@/ui/Artwork';
import { Text } from '@/ui/typography';
import { Button } from '@/ui/UI';
import { useAppColors, heading } from '@/ui/theme';
import { openJourneyLesson, skillDetails, type Journey } from './journey';

export function JourneyOverview({ journey }: { journey: Journey }) {
  const c = useAppColors();
  const milestone = journey.milestones.find((item) => item.status === 'current');
  const lessons = journey.milestones.flatMap((item) => item.lessons);
  const complete = lessons.filter((item) => item.status === 'completed').length;
  const next = journey.nextLesson;
  const waiting = lessons.some((item) => item.status === 'in_review');
  const summary = milestone?.description ?? (complete === lessons.length && complete > 0
    ? 'Bạn đã hoàn thành các chặng của trình độ này.' : 'Lộ trình đang được cập nhật.');
  return (
    <View style={{ gap: 16 }}>
      <View style={s.hero}>
        <View style={s.heroRow}>
          <View style={s.heroCopy}>
            <Text style={s.level}>Tiếng Anh  ·  {journey.level}</Text>
            <Text accessibilityRole="header" style={s.title}>{milestone?.title ?? 'Lộ trình của bạn'}</Text>
          </View>
          <Artwork size={84} dark />
        </View>
        <Text style={s.description}>{summary}</Text>
        <View accessibilityRole="progressbar" accessibilityLabel="Tiến độ trình độ hiện tại"
          accessibilityValue={{ min: 0, max: lessons.length || 1, now: complete }} style={s.track}>
          <View style={[s.progress, { width: `${lessons.length ? complete / lessons.length * 100 : 0}%` }]} />
        </View>
        <Text style={s.caption}>{complete}/{lessons.length} bài đã đạt</Text>
      </View>
      {next ? (
        <View style={[s.next, { backgroundColor: c.white, borderColor: c.border }]}>
          <View style={s.nextRow}>
            <Ionicons name={skillDetails[next.skill].icon} size={24} color={c.purpleDark} />
            <Text style={{ flex: 1, color: c.muted }}>Bài tiếp theo  ·  {skillDetails[next.skill].label}  ·  {next.minutes} phút</Text>
          </View>
          <Text accessibilityRole="header" style={[s.lessonTitle, { color: c.ink }]}>{next.title}</Text>
          <Button label="Vào bài học" icon="arrow-forward" onPress={() => openJourneyLesson(next)} />
        </View>
      ) : (
        <Button label={journey.canAdvance ? 'Tiếp tục sang trình độ mới' : waiting ? 'Xem các bài đang chờ chấm' : 'Xem lộ trình'}
          onPress={() => router.push('/study')} />
      )}
    </View>
  );
}

export function HomeHeader({ name }: { name: string }) {
  const c = useAppColors();
  return (
    <View style={s.homeHeader}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.muted }}>AstraLingo</Text>
        <Text accessibilityRole="header" style={[s.lessonTitle, { color: c.ink }]}>Chào {name}!</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Mở hồ sơ cá nhân" onPress={() => router.push('/profile')}
        style={[s.profile, { backgroundColor: c.lavender }]}>
        <Ionicons name="person-outline" size={23} color={c.purpleDark} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  homeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profile: { minWidth: 46, minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: '#23365B', borderRadius: 23, padding: 22, gap: 10 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroCopy: { flex: 1, minWidth: 0, gap: 5 },
  level: { color: '#F8D795', fontWeight: '700', fontSize: 15 },
  title: { fontFamily: heading, fontSize: 29, lineHeight: 36, color: '#FFFFFF' },
  description: { color: '#F0F3FF', fontSize: 15, lineHeight: 22 },
  track: { height: 8, backgroundColor: '#516384', borderRadius: 4, overflow: 'hidden', marginTop: 6 },
  progress: { height: '100%', backgroundColor: '#FFD690', borderRadius: 4 },
  caption: { color: '#F0F3FF', fontSize: 13 },
  next: { padding: 18, borderWidth: 1, borderRadius: 19, gap: 13 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  lessonTitle: { fontFamily: heading, fontSize: 24, lineHeight: 31 },
});
