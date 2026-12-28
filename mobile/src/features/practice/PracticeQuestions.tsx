import { View } from 'react-native';
import type { AnswerResult, Question } from '@/models/learning';
import { Choice, Copy, Panel, Section } from '@/ui/Learning';

export function Questions({
  questions,
  selections,
  onChange,
  disabled,
}: {
  disabled?: boolean;
  questions: Question[];
  selections: number[];
  onChange: (next: number[]) => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      {questions.map((item, i) => (
        <Panel key={i}>
          <Copy>
            {i + 1}. {item.prompt}
          </Copy>
          {item.options.map((option, index) => (
            <Choice
              key={index}
              label={option}
              selected={index === selections[i]}
              disabled={disabled}
              onPress={() => onChange(questions.map((_, k) => (k === i ? index : (selections[k] ?? -1))))}
            />
          ))}
        </Panel>
      ))}
    </View>
  );
}

export function Answers({ result }: { result: AnswerResult }) {
  return (
    <Section title={`${result.score}/100 · ${result.correct}/${result.total} câu đúng`}>
      {result.details.map((item, i) => (
        <Panel key={i}>
          <Copy>
            {i + 1}. {item.prompt}
          </Copy>
          <Copy>
            Bạn chọn {item.selected >= 0 ? item.options[item.selected] : 'Chưa trả lời'}
            {item.correct ? ' ✓' : ''}
          </Copy>
          {!item.correct && <Copy>Đáp án {item.options[item.answer]}</Copy>}
          {!!item.explanation && <Copy>{item.explanation}</Copy>}
        </Panel>
      ))}
    </Section>
  );
}
