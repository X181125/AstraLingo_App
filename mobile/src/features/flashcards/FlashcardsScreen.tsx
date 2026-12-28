import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { ActionNotice, Copy, Input, Panel, Pending, Section } from '@/ui/Learning';
import { View } from 'react-native';
import { DiscoveryRow, Segments } from '@/ui/DiscoveryUI';
import { Button } from '@/ui/UI';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import type { Deck, Page } from '@/models/learning';

export default function Flashcards() {
  const { token } = useAuth();
  const action = useAction();
  const params = useLocalSearchParams<{ view?: string; action?: string }>();
  const [view, setView] = useState<'mine' | 'explore' | 'learning'>(
    params.view === 'explore' ? 'explore' : params.view === 'mine' ? 'mine' : 'learning',
  );
  const [page, setPage] = useState(1);
  const [title, setTitle] = useState('');
  const [publicDeck, setPublicDeck] = useState(false);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const creating = params.action === 'create';
  const choosing = !!params.action && !creating;
  const learning = view === 'learning' && !params.action;
  const explore = view === 'explore' && !params.action;
  const decks = useFocusedData<Page<Deck>>(creating ? null :
    `/learn/decks?view=${explore ? 'explore' : 'mine'}&page=${page}${explore ? '&q=' + encodeURIComponent(query) : ''}`,
  );
  const stats = useFocusedData<{ dueToday: number; remembered: number; totalCards: number }>(
    learning ? '/flashcards/stats' : null,
  );
  const progress = useFocusedData<{ streak: number }>(learning ? '/account/progress' : null);
  return (
    <LearningScreen title={creating ? 'Create Word List' : choosing ? 'Choose a deck' : 'Flashcards'} back>
      {!creating && !choosing && (
        <>
          <Segments
            items={[
              { id: 'mine', label: 'My Lists' },
              { id: 'learning', label: 'Learning' },
              { id: 'explore', label: 'Explore' },
            ]}
            selected={view}
            onChange={(item) => {
              setView(item);
              setPage(1);
            }}
          />
          {learning && (
            <Panel>
              {!!stats.error && <Pending {...stats} />}
              {!!progress.error && <Pending {...progress} />}
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                {[
                  [progress.data?.streak, 'Day Streak'],
                  [stats.data?.dueToday, 'To Review'],
                  [stats.data?.remembered, 'Mastered'],
                ].map(([v, label]) => (
                  <View key={label} style={{ alignItems: 'center' }}>
                    <Copy>{v ?? ((label === 'Day Streak' ? progress.error : stats.error) ? '—' : '…')}</Copy>
                    <Copy>{label}</Copy>
                  </View>
                ))}
              </View>
            </Panel>
          )}
          {view === 'mine' && (
            <>
              <DiscoveryRow
                title="Create Word List"
                detail="Start a new English vocabulary deck"
                icon="add-circle-outline"
                onPress={() => router.push('/flashcards?action=create')}
              />
              <DiscoveryRow
                title="Practice"
                detail="Choose a deck to review"
                icon="play-circle-outline"
                onPress={() => router.push('/study/flashcards/practice')}
              />
              <DiscoveryRow
                title="Smart Create"
                detail="Generate flashcards from text"
                icon="sparkles-outline"
                onPress={() => router.push('/flashcards?action=generate_from_text')}
              />
            </>
          )}
        </>
      )}
      {creating ? (
        <Section title="Word list">
          <Input label="Tên bộ thẻ" value={title} editable={!action.busy} onChangeText={setTitle} maxLength={100} />
          <Copy>Learning language · English</Copy>
          <Segments
            items={[
              { id: 'private', label: 'Private' },
              { id: 'public', label: 'Public' },
            ]}
            selected={publicDeck ? 'public' : 'private'}
            onChange={(visibility) => !action.busy && setPublicDeck(visibility === 'public')}
          />
          <Button
            label="Tạo bộ thẻ"
            loading={action.busy}
            disabled={title.trim().length < 2}
            onPress={() =>
              void action.run(async () => {
                const deck = await api<Deck>('/learn/decks', {
                  token,
                  method: 'POST',
                  body: { title, isPublic: publicDeck },
                });
                setTitle('');
                router.replace({ pathname: '/flashcards/[id]', params: { id: deck.id } });
              })
            }
          />
        </Section>
      ) : explore ? (
        <>
          <Input
            label="Tìm bộ thẻ công khai"
            value={q}
            onChangeText={setQ}
            maxLength={100}
            onSubmitEditing={() => {
              setQuery(q.trim());
              setPage(1);
            }}
          />
          <Button
            label="Tìm kiếm"
            secondary
            onPress={() => {
              setQuery(q.trim());
              setPage(1);
            }}
          />
        </>
      ) : null}
      {learning && (
        <Section title="Learning">
          <Copy>Review words that are due today.</Copy>
        </Section>
      )}
      <ActionNotice action={action} />
      {!creating && <Pending {...decks} />}
      {!creating && !decks.error && !decks.loading && decks.data?.items.length === 0 && <Copy>Chưa tìm thấy bộ thẻ.</Copy>}
      {!creating &&
        !decks.loading &&
        decks.data?.items.map((item) => (
          <Panel key={item.id}>
            <Copy>
              {item.title} · {item._count?.cards ?? 0} thẻ
            </Copy>
            <Copy>{item.isPublic ? 'Công khai' : 'Riêng tư'}</Copy>
            <Button
              label="Mở bộ thẻ"
              secondary
              onPress={() =>
                router.push({
                  pathname: '/flashcards/[id]',
                  params: { id: item.id, ...(choosing && { deckView: params.action }) },
                })
              }
            />
          </Panel>
        ))}
      {page > 1 && <Button label="Trang trước" secondary onPress={() => setPage((old) => old - 1)} />}
      {decks.data?.hasMore && (
        <Button label="Trang sau" secondary onPress={() => setPage((old) => old + 1)} />
      )}
    </LearningScreen>
  );
}
