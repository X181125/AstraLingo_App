import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { Text } from '@/ui/typography';
import { useAppColors } from '@/ui/theme';

export default function ExamHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const c = useAppColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={onBack}
        style={{ padding: 10 }}
      >
        <Ionicons name="chevron-back" size={22} color={c.ink} />
      </Pressable>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '600', color: c.ink, flex: 1, textAlign: 'center' }}>
        {title}
      </Text>
      <View style={{ width: 42 }} />
    </View>
  );
}
