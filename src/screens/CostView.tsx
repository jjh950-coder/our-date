import { useState } from 'react';
import { useKeyboardScroll } from '../keyboard';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { COST_CATEGORIES, costTotal, DateRecord, DEFAULT_NAMES, Names, today, useStored, won } from '../storage';
import { C, s } from '../theme';

const monthOf = (d: string) => d.slice(0, 7);
function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
const monthLabel = (m: string) => `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;

// 한 달 정산 계산
export function settle(records: DateRecord[]) {
  let me = 0;
  let partner = 0;
  let together = 0;
  const byCat: Record<string, number> = {};
  for (const r of records)
    for (const c of r.costs ?? []) {
      if (c.payer === 'me') me += c.amount;
      else if (c.payer === 'partner') partner += c.amount;
      else together += c.amount;
      byCat[c.category] = (byCat[c.category] ?? 0) + c.amount;
    }
  const total = me + partner + together;
  // 같이 낸 돈은 이미 반반. 각자 낸 돈만 반씩 나누면 됨
  const diff = (me - partner) / 2; // + 이면 짝꿍이 나에게 보내기
  return { me, partner, together, total, byCat, diff };
}

export function CostView({ records, onOpen }: { records: DateRecord[]; onOpen: (r: DateRecord) => void }) {
  const [month, setMonth] = useState(monthOf(today()));
  const [names, setNames] = useStored<Names>('names', DEFAULT_NAMES);
  const [settled, setSettled] = useStored<Record<string, boolean>>('settledMonths', {});
  const [nameEdit, setNameEdit] = useState(false);

  const inMonth = records.filter((r) => monthOf(r.date) === month).sort((a, b) => b.date.localeCompare(a.date));
  const withCost = inMonth.filter((r) => costTotal(r) > 0);
  const st = settle(inMonth);
  const recent = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const recentTotals = recent.map((m) => settle(records.filter((r) => monthOf(r.date) === m)).total);
  const maxRecent = Math.max(1, ...recentTotals);
  const allTotal = records.reduce((a, r) => a + costTotal(r), 0);
  const isSettled = !!settled[month];
  const kb = useKeyboardScroll();

  return (
    <ScrollView ref={kb.ref} onScroll={kb.onScroll} scrollEventThrottle={16} style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.h1}>데이트 비용 💸</Text>
        <Pressable onPress={() => setNameEdit((v) => !v)} hitSlop={10}>
          <Text style={{ color: C.sub, fontSize: 12 }}>이름 바꾸기</Text>
        </Pressable>
      </View>
      <Text style={s.sub}>지금까지 함께 쓴 돈 {won(allTotal)}</Text>

      {nameEdit && (
        <View style={[s.card, { marginTop: 12 }]}>
          <Text style={[s.sub, { marginBottom: 6 }]}>정산에 보일 이름</Text>
          <View style={[s.row, { gap: 8 }]}>
            <TextInput style={[s.input, { flex: 1, minWidth: 0, width: 0 }]} value={names.me} onChangeText={(v) => setNames({ ...names, me: v })} placeholder="나" />
            <TextInput style={[s.input, { flex: 1, minWidth: 0, width: 0 }]} value={names.partner} onChangeText={(v) => setNames({ ...names, partner: v })} placeholder="여자친구" />
          </View>
          <Pressable style={[s.btn, { marginTop: 0 }]} onPress={() => setNameEdit(false)}>
            <Text style={s.btnText}>완료</Text>
          </Pressable>
        </View>
      )}

      <View style={[s.row, { justifyContent: 'space-between', marginTop: 16 }]}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={12} style={{ padding: 6 }}>
          <Text style={{ fontSize: 22, color: C.primary }}>‹</Text>
        </Pressable>
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>{monthLabel(month)}</Text>
        <Pressable onPress={() => setMonth(shiftMonth(month, 1))} hitSlop={12} style={{ padding: 6 }}>
          <Text style={{ fontSize: 22, color: C.primary }}>›</Text>
        </Pressable>
      </View>

      <View style={[s.card, { marginTop: 10, alignItems: 'center' }]}>
        <Text style={s.sub}>이번 달 데이트 비용</Text>
        <Text style={{ fontSize: 32, fontWeight: '800', color: C.text, marginTop: 4 }}>{won(st.total)}</Text>
        <Text style={[s.sub, { marginTop: 4 }]}>
          데이트 {inMonth.length}번{withCost.length ? ` · 한 번에 평균 ${won(st.total / withCost.length)}` : ''}
        </Text>
      </View>

      {st.total > 0 ? (
        <>
          <Text style={s.h2}>누가 냈나</Text>
          <View style={s.card}>
            <PayRow label={names.me} value={st.me} total={st.total} />
            <PayRow label={names.partner} value={st.partner} total={st.total} />
            {st.together > 0 && <PayRow label="같이(반반)" value={st.together} total={st.total} />}
          </View>

          <View style={[s.card, { backgroundColor: isSettled ? '#EEF8F0' : C.primarySoft, borderColor: isSettled ? '#EEF8F0' : C.primarySoft }]}>
            <Text style={[s.sub, { color: isSettled ? '#2E7D4F' : C.primary, fontWeight: '700' }]}>{isSettled ? '✓ 이번 달 정산 완료' : '반반 정산하면'}</Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginTop: 6 }}>
              {Math.abs(st.diff) < 1
                ? '딱 반반이에요 👏'
                : st.diff > 0
                  ? `${names.partner} → ${names.me}  ${won(st.diff)}`
                  : `${names.me} → ${names.partner}  ${won(-st.diff)}`}
            </Text>
            {Math.abs(st.diff) >= 1 && <Text style={[s.sub, { marginTop: 4 }]}>보내면 이번 달 데이트 비용이 정확히 반반이 돼요</Text>}
            <Pressable onPress={() => setSettled({ ...settled, [month]: !isSettled })} style={{ marginTop: 10 }}>
              <Text style={{ color: isSettled ? C.sub : C.primary, fontWeight: '700' }}>{isSettled ? '정산 완료 취소' : '정산했어요 ✓'}</Text>
            </Pressable>
          </View>

          <Text style={s.h2}>어디에 썼나</Text>
          <View style={s.card}>
            {COST_CATEGORIES.filter((c) => st.byCat[c]).map((c) => (
              <PayRow key={c} label={c} value={st.byCat[c]} total={st.total} />
            ))}
          </View>
        </>
      ) : (
        <Text style={[s.sub, { textAlign: 'center', marginTop: 16, lineHeight: 20 }]}>이번 달에 적은 비용이 없어요.{'\n'}데이트 기록을 쓸 때 "데이트 비용"에 금액을 넣어 보세요.</Text>
      )}

      <Text style={s.h2}>최근 6개월</Text>
      <View style={[s.card, { flexDirection: 'row', alignItems: 'flex-end', height: 150, gap: 8 }]}>
        {recent.map((m, i) => (
          <Pressable key={m} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }} onPress={() => setMonth(m)}>
            <Text style={{ fontSize: 9, color: C.sub, marginBottom: 2 }} numberOfLines={1}>
              {recentTotals[i] ? `${Math.round(recentTotals[i] / 10000)}만` : ''}
            </Text>
            <View style={{ width: '70%', height: `${Math.max(2, (recentTotals[i] / maxRecent) * 75)}%`, backgroundColor: m === month ? C.primary : C.primarySoft, borderRadius: 6 }} />
            <Text style={{ fontSize: 11, color: m === month ? C.primary : C.sub, marginTop: 4, fontWeight: m === month ? '700' : '400' }}>{Number(m.slice(5))}월</Text>
          </Pressable>
        ))}
      </View>

      {withCost.length > 0 && <Text style={s.h2}>이번 달 데이트별</Text>}
      {withCost.map((r) => (
        <Pressable key={r.id} style={[s.card, s.row, { paddingVertical: 12 }]} onPress={() => onOpen(r)}>
          <View style={{ flex: 1 }}>
            <Text style={s.sub}>{r.date}</Text>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={1}>
              {r.title || '데이트'}
            </Text>
          </View>
          <Text style={{ fontWeight: '800', color: C.text }}>{won(costTotal(r))}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function PayRow({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total ? (value / total) * 100 : 0;
  return (
    <View style={{ marginVertical: 6 }}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={{ color: C.text, fontWeight: '600' }}>{label}</Text>
        <Text style={{ color: C.text, fontWeight: '700' }}>
          {won(value)} <Text style={[s.sub, { fontSize: 12 }]}>{Math.round(pct)}%</Text>
        </Text>
      </View>
      <View style={{ height: 8, backgroundColor: C.primarySoft, borderRadius: 4, marginTop: 4, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: '100%', backgroundColor: C.primary, borderRadius: 4 }} />
      </View>
    </View>
  );
}
