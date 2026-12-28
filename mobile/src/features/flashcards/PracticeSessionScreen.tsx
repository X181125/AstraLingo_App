import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { LearningScreen } from '@/ui/LearningScreen';
import { useAction } from '@/core/useAction';
import { Copy, Panel, ActionNotice } from '@/ui/Learning';
import { Button, Notice } from '@/ui/UI';
import { useAuth } from '@/core/auth';
import { api } from '@/core/api';
import type { Card, Deck } from '@/models/learning';

export default function PracticeSession() {
  const { deckIds, deckId, id, mode, shuffle } = useLocalSearchParams<{
    deckIds?: string;
    deckId?: string;
    id?: string;
    mode?: string;
    shuffle?: string;
  }>();
  const { token, user } = useAuth(),
    action = useAction();
  const [cards, setCards] = useState<Card[]>(),
    [index, setIndex] = useState(0),
    [flipped, flip] = useState(false),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!token) return;
    const ctrl = new AbortController();
    async function load() {
      let keys: unknown;
      try {
        keys = deckIds ? JSON.parse(deckIds) : [deckId ?? id].filter(Boolean);
      } catch {
        throw Error('Invalid deck selection.');
      }
      if (!Array.isArray(keys) || !keys.length || keys.some(k =>
        !(typeof k === 'string' || typeof k === 'number') || !/^[\w-]{1,128}$/.test(String(k)))) {
        throw Error('Invalid deck selection.');
      }
      const decks: Deck[] = [];
      const ids = [...new Set(keys.map(String))];
      for (let start = 0; start < ids.length; start += 4) {
        if (ctrl.signal.aborted) return;
        const group = await Promise.all(ids.slice(start, start + 4).map(key =>
          api<Deck>('/learn/decks/' + encodeURIComponent(key), { token, signal: ctrl.signal }),
        ));
        decks.push(...group);
      }
      if (decks.some(deck => deck.ownerId !== user?.id)) throw Error('Copy public decks to My Lists before practising.');
      const due = decks
        .flatMap((d) => d.cards ?? [])
        .filter((c) => !c.reviews.length || Date.parse(c.reviews[0].nextReview) <= Date.now());
      if (shuffle === '1')
        for (let i = due.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [due[i], due[j]] = [due[j], due[i]];
        }
      if (!ctrl.signal.aborted) {
        setCards(due);
        setIndex(0);
        flip(false);
      }
    }
    setError('');
    setCards(undefined);
    load().catch((e) => {
      if (!ctrl.signal.aborted) setError(e.message);
    });
    return () => ctrl.abort();
  }, [token, user?.id, deckIds, deckId, id, shuffle, retry]);
  const card = cards?.[index];
  return (
    <LearningScreen title="Practice Session" back>
      <ActionNotice action={action} />
      {error ? (
        <>
          <Notice message={error} />
          {error !== 'Invalid deck selection.' && <Button label="Try again" onPress={() => setRetry((n) => n + 1)} />}
          <Button label="Choose decks" secondary onPress={() => router.replace('/study/flashcards/practice')} />
        </>
      ) : !cards ? (
        <Copy>Loading cards…</Copy>
      ) : card ? (
        <>
          <Copy>
            {index + 1} / {cards.length}
          </Copy>
          <Panel>
            <Copy>{mode === 'back' ? card.back : card.front}</Copy>
            {flipped && <Copy>{mode === 'back' ? card.front : card.back}</Copy>}
          </Panel>
          {!flipped ? (
            <Button label="Show answer" onPress={() => flip(true)} />
          ) : (
            ['again', 'hard', 'good', 'easy'].map((answer) => (
              <Button
                key={answer}
                label={answer}
                secondary
                disabled={action.busy}
                onPress={() =>
                  void action.run(async () => {
                    await api('/learn/cards/' + card.id + '/review', {
                      method: 'POST',
                      token,
                      body: { answer },
                    });
                    if (answer === 'again') {
                      setCards([...cards.slice(0, index), ...cards.slice(index + 1), card]);
                      flip(false);
                    } else if (index + 1 === cards.length)
                      router.replace({
                        pathname: '/study/flashcards/practice_complete',
                        params: { total: String(cards.length) },
                      });
                    else {
                      setIndex((i) => i + 1);
                      flip(false);
                    }
                  })
                }
              />
            ))
          )}
        </>
      ) : (
        <Panel>
          <Copy>No cards due for review.</Copy>
          <Button
            secondary
            label="Choose decks"
            onPress={() => router.replace('/study/flashcards/practice')}
          />
        </Panel>
      )}
    </LearningScreen>
  );
}
