import { LayoutChangeEvent, Pressable, Text, TextInput, View } from 'react-native';
import { COST_CATEGORIES, CostItem, Names, Payer, won } from '../storage';
import { C, s } from '../theme';


export function payerLabel(p: Payer, names: Names) {
  return p === 'me' ? names.me : p === 'partner' ? names.partner : '같이(반반)';
}

// 기록 화면 안의 "데이트 비용" 입력
// onItemLayout: 항목 카드의 위치(이 컴포넌트 기준), onItemFocus/onItemBlur: 입력칸 포커스 (키보드 스크롤용)
export function CostEditor({
  items,
  onChange,
  names,
  onItemLayout,
  onItemFocus,
  onItemBlur,
}: {
  items: CostItem[];
  onChange: (v: CostItem[]) => void;
  names: Names;
  onItemLayout: (id: string, y: number) => void;
  onItemFocus: (id: string) => void;
  onItemBlur: (id: string) => void;
}) {
  const set = (id: string, p: Partial<CostItem>) => onChange(items.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const add = () => onChange([...items, { id: String(Date.now()), label: '', category: '식사', amount: 0, payer: items[items.length - 1]?.payer ?? 'me' }]);
  const total = items.reduce((a, c) => a + (c.amount || 0), 0);

  return (
    <View>
      {items.map((c) => (
        <View key={c.id} style={[s.card, { padding: 12 }]} onLayout={(e: LayoutChangeEvent) => onItemLayout(c.id, e.nativeEvent.layout.y)}>
          <View style={[s.wrap, { gap: 6 }]}>
            {COST_CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => set(c.id, { category: cat })}
                style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: c.category === cat ? C.primary : C.primarySoft }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: c.category === cat ? '#fff' : C.primary }}>{cat}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[s.row, { gap: 8, marginTop: 10 }]}>
            <TextInput
              onFocus={() => onItemFocus(c.id)}
              onBlur={() => onItemBlur(c.id)}
              style={[s.input, { flex: 1, minWidth: 0, width: 0, marginBottom: 0 }]}
              value={c.label}
              onChangeText={(v) => set(c.id, { label: v })}
              placeholder={`내용 (예: ${c.category === '식사' ? '파스타' : c.category === '카페' ? '커피 2잔' : c.category})`}
            />
            <TextInput
              onFocus={() => onItemFocus(c.id)}
              onBlur={() => onItemBlur(c.id)}
              style={[s.input, { width: 120, marginBottom: 0, textAlign: 'right' }]}
              value={c.amount ? String(c.amount) : ''}
              onChangeText={(v) => set(c.id, { amount: parseInt(v.replace(/[^0-9]/g, '') || '0', 10) })}
              placeholder="금액(원)"
              keyboardType="number-pad"
            />
          </View>
          <View style={[s.row, { gap: 6, marginTop: 10 }]}>
            <Text style={[s.sub, { fontSize: 12, marginRight: 2 }]}>낸 사람</Text>
            {(['me', 'partner', 'together'] as Payer[]).map((p) => (
              <Pressable
                key={p}
                onPress={() => set(c.id, { payer: p })}
                style={{ flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: c.payer === p ? C.primary : C.line, backgroundColor: c.payer === p ? C.primarySoft : C.card }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: c.payer === p ? C.primary : C.sub }} numberOfLines={1}>
                  {payerLabel(p, names)}
                </Text>
              </Pressable>
            ))}
            <Pressable onPress={() => onChange(items.filter((x) => x.id !== c.id))} hitSlop={8} style={{ paddingLeft: 6 }}>
              <Text style={{ color: C.sub, fontSize: 18 }}>✕</Text>
            </Pressable>
          </View>
        </View>
      ))}
      <Pressable style={[s.btnGhost, { marginTop: 0 }]} onPress={add}>
        <Text style={s.btnGhostText}>＋ 비용 추가</Text>
      </Pressable>
      {total > 0 && <Text style={{ textAlign: 'right', marginTop: 8, fontWeight: '800', color: C.text }}>합계 {won(total)}</Text>}
    </View>
  );
}
