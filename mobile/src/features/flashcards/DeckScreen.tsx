import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { useFocusedData } from '@/core/useFocusedData';
import { ActionNotice, Choice, Copy, Input, Panel, Pending, Section } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { ConfirmButton } from '@/ui/ConfirmButton';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import type { Card, CardInput, Deck } from '@/models/learning';
import { DeckReview } from './DeckReview';

export default function DeckScreen() {
  const {
    id,
    deckView: screen,
    cardId,
  } = useLocalSearchParams<{ id: string; deckView?: string; cardId?: string }>();
  const heading = (
    {
      practice: 'Practice',
      practice_session: 'Practice Session',
      practice_complete: 'Session Completed!',
      edit_deck: 'Edit Deck',
      edit_flashcard: 'Edit Flashcard',
      generate_from_text: 'Smart Create',
    } as Record<string, string>
  )[screen ?? ''];
  const path = id ? `/learn/decks/${encodeURIComponent(id)}` : null;
  const deck = useFocusedData<Deck>(path);
  return (
    <LearningScreen
      title={heading ?? deck.data?.title ?? 'Flashcards'}
      subtitle={heading && deck.data?.title}
      back
    >
      <Pending {...deck} />
      {deck.data && path && (
        <DeckContent
          key={[id, screen, cardId].join('/')}
          screen={screen}
          cardId={cardId}
          deck={deck.data}
          path={path}
          reload={deck.reload}
          refreshing={deck.loading || !!deck.error}
        />
      )}
    </LearningScreen>
  );
}

function DeckContent({
  deck,
  path,
  reload,
  refreshing,
  screen,
  cardId,
}: {
  screen?: string;
  cardId?: string;
  deck: Deck;
  path: string;
  reload: () => void;
  refreshing: boolean;
}) {
  const { token, user } = useAuth();
  const action = useAction();
  const ai = useFocusedData<{ available: boolean }>('/learn/ai/capabilities');
  const [title, setTitle] = useState(deck.title);
  const [isPublic, setPublic] = useState(deck.isPublic);
  const original = deck.cards?.find((c) => c.id === cardId || String(c.publicId) === cardId);
  const [front, setFront] = useState(original?.front ?? '');
  const [back, setBack] = useState(original?.back ?? '');
  const [batch, setBatch] = useState('');
  const [topic, setTopic] = useState('');
  const [generated, setGenerated] = useState<CardInput[]>([]);
  const [editing, setEditing] = useState<string | undefined>(original?.id);
  const [reviewing, setReviewing] = useState(screen === 'practice_session');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const mine = user?.id === deck.ownerId;
  const cards = deck.cards ?? [];
  async function add(list: CardInput[]) {
    await api(path + '/cards', { token, method: 'POST', body: { cards: list } });
    reload();
    action.setSuccess(`Đã thêm ${list.length} thẻ.`);
  }
  function edit(card: Card) {
    setEditing(card.id);
    setFront(card.front);
    setBack(card.back);
  }
  function resetCard() {
    setEditing(undefined);
    setFront('');
    setBack('');
  }

  if (!mine)
    return (
      <>
        <ActionNotice action={action} />
        <Button
          label="Sao chép vào bộ thẻ của tôi"
          loading={action.busy}
          onPress={() =>
            void action.run(async () => {
              const copy = await api<Deck>(path + '/clone', { token, method: 'POST' });
              router.replace({ pathname: '/flashcards/[id]', params: { id: copy.id } });
            })
          }
        />
        {cards.map((card) => (
          <Panel key={card.id}>
            <Copy>{card.front}</Copy>
            <Copy>{card.back}</Copy>
          </Panel>
        ))}
      </>
    );

  const full = !['edit_deck', 'edit_flashcard', 'generate_from_text', 'practice', 'practice_session'].includes(screen ?? '');
  if (screen === 'practice_complete')
    return (
      <Panel>
        <Copy>{cards.filter((c) => c.reviews.length).length} cards reviewed</Copy>
        <Button label="Back to decks" onPress={() => router.replace('/flashcards')} />
      </Panel>
    );
  return (
    <>
      <ActionNotice action={action} />
      {(full || screen === 'practice' || screen === 'practice_session') && (
        <DeckReview cards={cards} action={action} reviewing={reviewing} setReviewing={setReviewing}
          refreshing={refreshing} reload={reload} />
      )}
      {!reviewing && (
        <>
          {(full || screen === 'edit_deck') && (
            <Section title="Cài đặt bộ thẻ">
              <Input editable={!action.busy} label="Tên bộ thẻ" value={title} onChangeText={setTitle} maxLength={100} />
              <Choice
                label={isPublic ? 'Công khai cho cộng đồng' : 'Riêng tư'}
                selected={isPublic}
                disabled={action.busy}
                onPress={() => setPublic((value) => !value)}
              />
              <Button
                label="Lưu cài đặt"
                secondary
                disabled={title.trim().length < 2 || action.busy}
                onPress={() =>
                  void action.run(async () => {
                    await api(path, { token, method: 'PATCH', body: { title, isPublic } });
                    reload();
                    action.setSuccess('Đã lưu bộ thẻ.');
                  })
                }
              />
            </Section>
          )}
          {(full || screen === 'edit_flashcard' || screen === 'generate_from_text') && (
            <Section
              title={
                screen === 'generate_from_text' ? 'Smart Create' : editing ? 'Chỉnh sửa thẻ' : 'Thêm thẻ'
              }
            >
              {screen !== 'generate_from_text' && (
                <>
                  <Input editable={!action.busy} label="Mặt trước" value={front} onChangeText={setFront} maxLength={180} />
                  <Input editable={!action.busy} label="Mặt sau" value={back} onChangeText={setBack} maxLength={500} />
                  <Button
                    label={editing ? 'Lưu chỉnh sửa' : 'Thêm thẻ'}
                    disabled={action.busy || !front.trim() || !back.trim()}
                    onPress={() =>
                      void action.run(async () => {
                        if (editing) {
                          await api(`/learn/cards/${editing}`, {
                            token,
                            method: 'PUT',
                            body: { front, back },
                          });
                          reload();
                          action.setSuccess('Đã sửa thẻ.');
                        } else await add([{ front, back }]);
                        resetCard();
                      })
                    }
                  />
                  {editing && <Button label="Hủy chỉnh sửa" disabled={action.busy} secondary onPress={resetCard} />}
                  <Input
                    label="Thêm hàng loạt (mỗi dòng: từ | nghĩa)"
                    multiline
                    editable={!action.busy}
                    value={batch}
                    onChangeText={setBatch}
                    maxLength={10_000}
                  />
                  <Button
                    label="Thêm thẻ hàng loạt"
                    secondary
                    disabled={!batch.trim() || action.busy}
                    onPress={() =>
                      void action.run(async () => {
                        const list = batch
                          .split('\n')
                          .filter((line) => line.trim())
                          .map((line) => {
                            const split = line.indexOf('|');
                            if (split < 0 || !line.slice(0, split).trim() || !line.slice(split + 1).trim()) throw new Error('Mỗi dòng cần một dấu | ngăn cách hai mặt thẻ.');
                            return { front: line.slice(0, split).trim(), back: line.slice(split + 1).trim() };
                          });
                        if (list.length > 40) throw new Error('Mỗi lần thêm tối đa 40 thẻ.');
                        await add(list);
                        setBatch('');
                      })
                    }
                  />
                </>
              )}
              {screen === 'generate_from_text' && <Pending {...ai} />}
              {screen === 'generate_from_text' && ai.data && !ai.data.available && (
                <Copy>The server needs an AI provider to generate cards.</Copy>
              )}
              {ai.data?.available && (
                <>
                  <Input
                    label="Chủ đề hoặc đoạn văn để sinh thẻ"
                    multiline
                    value={topic}
                    onChangeText={setTopic}
                    maxLength={10_000}
                  />
                  <Button
                    label="Tạo thẻ bằng AI"
                    secondary
                    disabled={!topic.trim() || action.busy}
                    onPress={() =>
                      void action.run(async () => {
                        const { cards: result } = await api<{ cards: CardInput[] }>('/learn/ai', {
                          token,
                          method: 'POST',
                          timeoutMs: 55_000,
                          body: { task: 'flashcards', text: topic },
                        });
                        setGenerated(result);
                      })
                    }
                  />
                  {generated.length > 0 && (
                    <Panel>
                      {generated.map((item, index) => (
                        <Copy key={index}>
                          {item.front} · {item.back}
                        </Copy>
                      ))}
                      <Button
                        label="Lưu các thẻ đã sinh"
                        disabled={action.busy}
                        onPress={() =>
                          void action.run(async () => {
                            await add(generated);
                            setGenerated([]);
                          })
                        }
                      />
                    </Panel>
                  )}
                </>
              )}
            </Section>
          )}
          {(full || screen === 'edit_flashcard') && (
            <Section title="Danh sách thẻ">
              {!cards.length && <Copy>Bộ thẻ chưa có nội dung.</Copy>}
              {cards.map((card) => (
                <Panel key={card.id}>
                  <Copy>
                    {card.front} · {card.back}
                  </Copy>
                  <Copy>
                    {card.reviews[0]
                      ? `Hộp ${card.reviews[0].box} · ôn lại ${new Date(card.reviews[0].nextReview).toLocaleDateString('vi-VN')}`
                      : 'Chưa ôn'}
                  </Copy>
                  <Button label="Chỉnh sửa thẻ" disabled={action.busy || refreshing} secondary onPress={() => edit(card)} />
                  <ConfirmButton
                    label="Xóa thẻ"
                    confirm="Xác nhận xóa thẻ"
                    cancel="Giữ thẻ"
                    disabled={action.busy || refreshing}
                    onConfirm={() =>
                      void action.run(async () => {
                        await api(`/learn/cards/${card.id}`, { token, method: 'DELETE' });
                        if (editing === card.id) resetCard();
                        action.setSuccess('Đã xóa thẻ.');
                        reload();
                      })
                    }
                  />
                </Panel>
              ))}
              {deleteConfirm && <Copy>Xóa bộ thẻ sẽ xóa các thẻ và lịch ôn của bộ này.</Copy>}
              <Button
                label={deleteConfirm ? 'Xác nhận xóa bộ thẻ' : 'Xóa bộ thẻ'}
                secondary
                disabled={action.busy}
                onPress={() => {
                  if (!deleteConfirm) {
                    setDeleteConfirm(true);
                    return;
                  }
                  void action.run(async () => {
                    await api(path, { token, method: 'DELETE' });
                    if (router.canDismiss()) router.back();
                    else router.replace('/flashcards?view=mine');
                  });
                }}
              />
              {deleteConfirm && (
                <Button label="Giữ bộ thẻ" disabled={action.busy} secondary onPress={() => setDeleteConfirm(false)} />
              )}
            </Section>
          )}
        </>
      )}
      <ActionNotice action={action} />
    </>
  );
}
