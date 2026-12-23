import { View } from 'react-native';
import { Copy, Panel, Section, useLearningColors } from '@/ui/Learning';
import { Text } from '@/ui/typography';
import { heading } from '@/ui/theme';
import type { WritingReview } from '@/models/writing-reviews';

export function OfficialWritingReview({ review, speaking = false }: { review: WritingReview; speaking?: boolean }) {
  const c = useLearningColors();
  return (
    <Section title="Kết quả chính thức">
      <View style={{ backgroundColor: c.lavender, borderRadius: 16, padding: 16, gap: 5 }}>
        <Text style={{ color: c.purpleDark, fontFamily: heading, fontSize: 32 }}>
          {review.score}/100
        </Text>
        {review.publishedAt && (
          <Text style={{ color: c.muted }}>Gửi ngày {new Date(review.publishedAt).toLocaleDateString('vi-VN')}</Text>
        )}
      </View>
      <Section title={speaking ? 'Góp ý của giáo viên' : 'Góp ý của quản trị'}>
        <Copy selectable>{review.comment}</Copy>
      </Section>
      {review.criteria.length > 0 && (
        <Section title="Điểm theo tiêu chí">
          {review.criteria.map((item, index) => (
            <Panel key={index}>
              <Text style={{ color: c.ink, fontWeight: '600' }}>{item.name} · {item.score}/100</Text>
              {!!item.comment && <Copy selectable>{item.comment}</Copy>}
            </Panel>
          ))}
        </Section>
      )}
      {!!review.suggestedText && (
        <Section title={speaking ? 'Mẫu nói gợi ý' : 'Bản viết gợi ý'}>
          <Copy selectable>{review.suggestedText}</Copy>
        </Section>
      )}
    </Section>
  );
}
