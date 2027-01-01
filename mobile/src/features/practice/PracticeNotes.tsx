import type { Annotation } from '@/models/learning';
import { useState } from 'react';
import { router } from 'expo-router';
import { Choices, Copy, Input, Panel, Pending, Section } from '@/ui/Learning';
import { Button } from '@/ui/UI';
import { ConfirmButton } from '@/ui/ConfirmButton';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth';
import type { PracticeSession } from './usePracticeSession';

const markTypes = ['HIGHLIGHT', 'NOTE', 'BOOKMARK'] as const;
const markName = { HIGHLIGHT: 'Tô sáng', NOTE: 'Ghi chú', BOOKMARK: 'Đánh dấu' };

export function PracticeNotes({ session, path }: { session: PracticeSession; path: string }) {
  const { action, marks, section, overview } = session;
  const auth = useAuth();
  const [quote, setQuote] = useState('');
  const [note, setNote] = useState('');
  const [word, setWord] = useState('');
  const [meaning, setMeaning] = useState('');
  const [kind, setKind] = useState<Annotation['kind']>('HIGHLIGHT');
  if (!overview && section !== 'notes') return null;
  return (
    <>
      <Section title="Ghi chú và dấu trang">
        <Choices disabled={action.busy} values={markTypes} value={kind} label={(item) => markName[item]} onChange={setKind} />
        {kind !== 'BOOKMARK' && (
          <Input editable={!action.busy} label="Đoạn trích nguyên văn" value={quote} onChangeText={setQuote} maxLength={500} />
        )}
        {kind === 'NOTE' && (
          <Input
            label="Nội dung ghi chú"
            editable={!action.busy}
            multiline
            value={note}
            onChangeText={setNote}
            maxLength={1000}
          />
        )}
        <Button
          label="Lưu đánh dấu"
          secondary
          disabled={action.busy || (kind === 'HIGHLIGHT' && !quote.trim()) || (kind === 'NOTE' && !note.trim())}
          onPress={() =>
            void action.run(async () => {
              await api(path + '/annotations', {
                token: auth.token,
                method: 'POST',
                body: {
                  kind,
                  quote: kind === 'BOOKMARK' ? '' : quote,
                  note: kind === 'NOTE' ? note : '',
                },
              });
              setQuote('');
              setNote('');
              marks.reload();
              action.setSuccess('Đã lưu đánh dấu.');
            })
          }
        />
        <Pending {...marks} />
        {marks.data?.map((item) => (
          <Panel key={item.id}>
            <Copy>
              {markName[item.kind]}
              {item.quote ? ` · ${item.quote}` : ''}
            </Copy>
            {!!item.note && <Copy>{item.note}</Copy>}
            <ConfirmButton
              label="Bỏ đánh dấu"
              confirm="Xác nhận bỏ đánh dấu"
              disabled={action.busy || marks.loading}
              onConfirm={() =>
                void action.run(async () => {
                  await api(`/study/annotations/${item.id}`, { token: auth.token, method: 'DELETE' });
                  marks.reload();
                })
              }
            />
          </Panel>
        ))}
      </Section>
      <Section title="Lưu từ vựng">
        <Input editable={!action.busy} label="Từ hoặc cụm từ" value={word} onChangeText={setWord} maxLength={120} />
        <Input editable={!action.busy} label="Nghĩa (không bắt buộc)" value={meaning} onChangeText={setMeaning} maxLength={500} />
        <Button
          label="Thêm vào từ đã lưu"
          secondary
          disabled={!word.trim() || action.busy}
          onPress={() =>
            void action.run(async () => {
              await api('/study/words', { token: auth.token, method: 'PUT', body: { word, meaning } });
              setWord('');
              setMeaning('');
              action.setSuccess('Đã lưu từ vựng.');
            })
          }
        />
        <Button
          label="Mở từ điển và từ đã lưu"
          secondary
          onPress={() => router.push('/dictionary?mode=saved')}
        />
      </Section>
    </>
  );
}
