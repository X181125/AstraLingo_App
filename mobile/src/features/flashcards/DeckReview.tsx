import { useState } from 'react';
import { useAction } from '@/core/useAction';
import { Choice, Copy, Panel, Section } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import type { Card } from '@/models/learning';

const ratings = [
  { id: 'again', label: 'Quên · ôn lại ngay' },
  { id: 'hard', label: 'Khó · 1 ngày' },
  { id: 'good', label: 'Nhớ được' },
  { id: 'easy', label: 'Dễ' },
];

export function DeckReview({ cards, action, reviewing, setReviewing, refreshing, reload }: {
  cards: Card[];
  action: ReturnType<typeof useAction>;
  reviewing: boolean;
  setReviewing: (value: boolean) => void;
  refreshing: boolean;
  reload: () => void;
}) {
  const { token } = useAuth();
  const [side, setSide] = useState(false);
  const [pendingReview, setPendingReview] = useState('');
  const due = cards.filter(
    (card) => !card.reviews.length || Date.parse(card.reviews[0].nextReview) <= Date.now(),
  );
  const next = due.find((card) => card.id !== pendingReview) ?? due[0];

  return (
    <Section title="Ôn tập">
      <Copy>
        {due.length} thẻ đến hạn · {cards.filter((card) => card.reviews.length).length}/{cards.length} thẻ
        đã ôn
      </Copy>
      <Button
        label={reviewing ? 'Kết thúc ôn tập' : 'Ôn thẻ đến hạn'}
        secondary={reviewing}
        disabled={action.busy || (!reviewing && (!due.length || refreshing))}
        onPress={() => {
          setReviewing(!reviewing);
          setSide(false);
          setPendingReview('');
        }}
      />
      {reviewing &&
        (next ? (
          <Panel>
            <Copy>{next.front}</Copy>
            {side && <Copy>{next.back}</Copy>}
            <Button
              label={side ? 'Ẩn đáp án' : 'Lật thẻ'}
              disabled={action.busy || refreshing}
              secondary
              onPress={() => setSide((value) => !value)}
            />
            {side &&
              ratings.map((item) => (
                <Choice
                  key={item.id}
                  label={item.label}
                  disabled={action.busy || refreshing}
                  onPress={() =>
                    void action.run(async () => {
                      await api(`/learn/cards/${next.id}/review`, {
                        token,
                        method: 'POST',
                        body: { answer: item.id },
                      });
                      setSide(false);
                      setPendingReview(next.id);
                      reload();
                      action.setSuccess('Đã lưu lịch ôn tiếp theo.');
                    })
                  }
                />
              ))}
          </Panel>
        ) : (
          <Copy>Bạn đã ôn hết thẻ đến hạn.</Copy>
        ))}
    </Section>
  );
}
