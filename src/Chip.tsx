import { Pressable, Text } from 'react-native';
import { C } from './theme';

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        backgroundColor: active ? C.primary : C.card,
        borderWidth: 1,
        borderColor: active ? C.primary : C.line,
      }}
    >
      <Text style={{ color: active ? '#fff' : C.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Stars({ value, onChange, size = 22 }: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <Text style={{ fontSize: size, letterSpacing: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Text key={n} onPress={onChange ? () => onChange(n) : undefined} style={{ color: n <= value ? '#FFB400' : '#DDD' }}>
          ★
        </Text>
      ))}
    </Text>
  );
}
