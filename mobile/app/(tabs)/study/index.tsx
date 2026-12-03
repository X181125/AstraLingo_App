import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/typography';
import { DiscoveryRow, type IconName } from '@/components/DiscoveryUI';
import { LearningScreen, Section } from '@/components/Learning';
import { LessonLibrary } from '@/components/LessonLibrary';
import { skills, type Skill } from '@/src/learning';
import { heading, useAppColors } from '@/src/theme';

type Item = [title: string, detail: string, icon: IconName, path: string];
const sections: { title: string; items: Item[] }[] = [
  {
    title: 'Content',
    items: [
      [
        'Explore',
        'Discover English lessons from the community.',
        'compass-outline',
        '/study/content/explore',
      ],
      [
        'My Content',
        'Manage your drafts and published lessons.',
        'folder-open-outline',
        '/study/content/mine',
      ],
    ],
  },
  {
    title: 'Core',
    items: [
      ['Online Exam', 'Sit a timed SAT paper and review your score.', 'document-text-outline', '/study/exam'],
      ['Flashcards', 'Review vocabulary due today.', 'layers-outline', '/flashcards'],
      ['Mini Quiz', 'Take a short quiz by topic.', 'flash-outline', '/study/quiz'],
    ],
  },
  {
    title: 'Skills Practice',
    items: [
      [
        'Listening Practice',
        'Listen to audio and follow the transcript.',
        'headset-outline',
        '/study/listening',
      ],
      ['Reading Practice', 'Read a passage and answer questions.', 'book-outline', '/study/reading'],
      ['Speaking Practice', 'Record and review a response.', 'mic-outline', '/study/speaking'],
      ['Writing Practice', 'Draft, revise and submit your writing.', 'pencil-outline', '/study/writing'],
    ],
  },
  {
    title: 'Tools',
    items: [
      ['Vocabulary Builder', 'Find and save English words.', 'library-outline', '/dictionary/explorer'],
      ['Grammar Practice', 'Practise with English grammar quizzes.', 'create-outline', '/study/grammar'],
      ['Pronunciation', 'Practise speaking aloud.', 'volume-high-outline', '/study/speaking'],
      ['Study Plan', 'View your goals and progress.', 'calendar-outline', '/study/plan'],
    ],
  },
];
export default function Study() {
  const { skill, view } = useLocalSearchParams<{ skill?: Skill; view?: string }>();
  const { width, fontScale } = useWindowDimensions();
  const c = useAppColors();
  const useColumns = width >= 600 && fontScale <= 1.3;
  if (view || (skill && skills.includes(skill)))
    return <LessonLibrary initialSkill={skill} mine={view === 'mine'} />;
  return (
    <LearningScreen title="Study">
      {sections.map((section) => (
        <Section key={section.title} title={section.title}>
          {section.title === 'Core' ? (
            <View style={[s.activities, useColumns && s.columns]}>
              {section.items.map(([title, detail, icon, path], index) => (
                <Pressable
                  key={path}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  onPress={() => router.push(path)}
                  style={({ pressed }) => [
                    s.activity,
                    useColumns && { flex: 1, alignItems: 'flex-start' },
                    { backgroundColor: ['#183664', '#1D574C', '#693F61'][index], opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Ionicons name={icon} size={25} color="#FFE29A" />
                  <View style={s.activityCopy}>
                    <Text style={s.activityTitle}>{title}</Text>
                    <Text style={s.activityDetail}>{detail}</Text>
                  </View>
                  {!useColumns && <Ionicons name="arrow-forward" size={18} color="#fff" />}
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={[s.rows, { borderColor: c.border, backgroundColor: c.white }]}>
              {section.items.map(([title, detail, icon, path]) => (
                <DiscoveryRow key={path} plain {...{ title, detail, icon }} onPress={() => router.push(path)} />
              ))}
            </View>
          )}
        </Section>
      ))}
    </LearningScreen>
  );
}

const s = StyleSheet.create({
  rows: { borderWidth: 1, borderRadius: 17, paddingHorizontal: 12, gap: 2 },
  activities: { gap: 9 },
  columns: { flexDirection: 'row' },
  activity: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, minHeight: 72, padding: 14, gap: 12 },
  activityCopy: { flex: 1, minWidth: 0, gap: 4 },
  activityTitle: { color: '#fff', fontFamily: heading, fontSize: 18 },
  activityDetail: { color: '#F3F5FE', fontSize: 13, lineHeight: 18 },
});
