import { View } from 'react-native';
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { DiscoveryRow, SearchBox, Segments, skillVisuals } from '@/ui/DiscoveryUI';
import { LearningScreen } from '@/ui/LearningScreen';
import { useFocusedData } from '@/core/useFocusedData';
import { Panel, Copy, Section, Choice, Pending } from '@/ui/Learning';
import { CourseCard } from './CourseCard';
import { Button } from '@/ui/UI';
import type { Course } from '@/models/types';
import { skillName, type Page, type StudyLesson } from '@/models/learning';

const scopes = [
  { id: 'courses', label: 'Khóa học' },
  { id: 'lessons', label: 'Bài luyện' },
] as const;

export default function SearchCourses() {
  const params = useLocalSearchParams<{ q?: string; category?: string; label?: string; scope?: string }>();
  return <SearchResults key={JSON.stringify(params)} {...params} />;
}

function SearchResults({ q = '', category, label, scope }: { q?: string; category?: string; label?: string; scope?: string }) {
  const [text, setText] = useState(q),
    [query, setQuery] = useState(q),
    [active, setActive] = useState<'courses' | 'lessons'>(scope === 'lessons' ? 'lessons' : 'courses'),
    [page, setPage] = useState(1);
  const criteria = new URLSearchParams({ page: String(page), q: query });
  const courses = useFocusedData<Page<Course>>(
    active === 'courses'
      ? '/me/courses?' + criteria + (category ? '&category=' + encodeURIComponent(category) : '')
      : null,
  );
  const lessons = useFocusedData<Page<StudyLesson>>(active === 'lessons' ? '/study/lessons?forLevel=me&view=explore&' + criteria : null);
  const result = active === 'courses' ? courses : lessons;
  const [recent, setRecent] = useState<string[]>(q ? [q] : []);
  function search(value: string) {
    const term = value.trim();
    setQuery(term);
    setPage(1);
    if (term) setRecent((items) => [term, ...items.filter((x) => x !== term)].slice(0, 8));
  }
  return (
    <LearningScreen title={active === 'courses' && label ? label : 'Tìm nội dung'} back>
      <Segments
        items={scopes}
        selected={active}
        onChange={(next) => {
          setActive(next);
          search(text);
        }}
      />
      <SearchBox
        label="Tìm bài luyện hoặc khóa học"
        placeholder={active === 'courses' ? 'Tìm khóa học…' : 'Tìm bài luyện…'}
        value={text}
        onChange={setText}
        onSubmit={() => search(text)}
        clear={() => {
          setText('');
          search('');
        }}
      />
      {!query && recent.length > 0 && (
        <Section title="Tìm kiếm gần đây">
          {recent.map((term) => (
              <View key={term} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <Choice
                  label={term}
                  onPress={() => {
                    setText(term);
                    search(term);
                  }}
                />
                <Choice
                  label={'Xóa ' + term}
                  onPress={() => setRecent((items) => items.filter((x) => x !== term))}
                >
                  ×
                </Choice>
              </View>
          ))}
        </Section>
      )}
      <Pending {...result} />
      {active === 'courses' && courses.data?.items.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
      {active === 'lessons' && lessons.data?.items.map((lesson) => (
        <DiscoveryRow
          key={lesson.id}
          {...skillVisuals[lesson.contentType]}
          caption={skillName[lesson.contentType]}
          title={lesson.title}
          detail={lesson.preview}
          onPress={() => router.push('/study/content/' + lesson.contentType.toLowerCase() + '/' + lesson.id)}
        />
      ))}
      {result.data?.items.length === 0 && (
        <Panel>
          <Copy>{active === 'courses' ? 'Không tìm thấy khóa học phù hợp.' : 'Không tìm thấy bài luyện phù hợp.'}</Copy>
        </Panel>
      )}
      {page > 1 && <Button secondary label="Trang trước" onPress={() => setPage(page - 1)} />}
      {result.data?.hasMore && <Button secondary label="Trang sau" onPress={() => setPage(page + 1)} />}
    </LearningScreen>
  );
}
