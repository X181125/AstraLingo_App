import type { PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type TextInputProps } from 'react-native';
import type { useAction } from '@/core/useAction';
import { colors, heading, useAppColors } from './theme';
import { Text, TextInput } from './typography';
import { Button, Notice } from './UI';

export function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  const c = useAppColors();
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: heading, color: c.ink, fontSize: 20 }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Copy({ children, selectable }: { children: ReactNode; selectable?: boolean }) {
  const c = useAppColors();
  return (
    <Text selectable={selectable} style={{ color: c.ink, fontSize: 15, lineHeight: 24 }}>
      {children}
    </Text>
  );
}

export function Panel({ children }: PropsWithChildren) {
  const c = useAppColors();
  return <View style={[styles.panel, { backgroundColor: c.white, borderColor: c.border }]}>{children}</View>;
}

export function Input({ label, multiline, ...props }: TextInputProps & { label: string }) {
  const c = useAppColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: c.ink, fontWeight: '600' }}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        multiline={multiline}
        style={[
          styles.input,
          { color: c.ink, backgroundColor: c.white, borderColor: c.border },
          multiline && { minHeight: 110, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function Choice({
  label,
  children,
  selected,
  disabled,
  onPress,
}: PropsWithChildren<{ label: string; selected?: boolean; disabled?: boolean; onPress: () => void }>) {
  const c = useAppColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={selected}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.choice,
        { borderColor: selected ? c.purple : c.border, backgroundColor: selected ? c.lavender : c.white },
      ]}
    >
      <Text style={{ color: selected ? c.purpleDark : c.ink, fontWeight: selected ? '700' : '500' }}>
        {children ?? label}
      </Text>
    </Pressable>
  );
}

export function Highlighted({ text, quotes }: { text: string; quotes: string[] }) {
  const ranges = quotes
    .filter(Boolean)
    .flatMap((quote) => {
      const start = text.indexOf(quote);
      return start < 0 ? [] : [{ start, end: start + quote.length }];
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const segments: ReactNode[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    segments.push(
      text.slice(cursor, range.start),
      <Text key={range.start} style={{ backgroundColor: '#F9DE8B', color: '#24213B' }}>
        {text.slice(range.start, range.end)}
      </Text>,
    );
    cursor = range.end;
  }
  return (
    <>
      {segments}
      {text.slice(cursor)}
    </>
  );
}

export function Choices<T extends string | number>({
  values,
  value,
  label,
  onChange,
  disabled,
}: {
  values: readonly T[];
  value: T | null;
  disabled?: boolean;
  label?: (item: T) => string;
  onChange: (item: T) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {values.map((item) => (
        <Choice
          key={item}
          label={label?.(item) ?? String(item)}
          selected={item === value}
          disabled={disabled}
          onPress={() => onChange(item)}
        />
      ))}
    </View>
  );
}

export function Pending({
  loading,
  error,
  reload,
}: {
  loading?: boolean;
  error?: string;
  reload?: () => void;
}) {
  if (loading) return <ActivityIndicator color={colors.purple} />;
  if (!error) return null;
  return (
    <>
      <Notice message={error} />
      {reload && <Button label="Thử lại" secondary onPress={reload} />}
    </>
  );
}

export function ActionNotice({ action }: { action: ReturnType<typeof useAction> }) {
  return (
    <>
      <Notice message={action.error} />
      <Notice success message={action.success} />
    </>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 10 },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 46, fontSize: 15 },
  choice: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    minHeight: 44,
  },
});
