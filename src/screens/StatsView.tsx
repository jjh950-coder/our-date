import { Pressable, ScrollView, Text, View } from 'react-native';
import { costTotal, DateRecord, daysSince, won } from '../storage';
import { C, s } from '../theme';

/** 주소에서 동네 이름 뽑기: "서울 마포구 서교동 123" → "마포구 서교동" */
function hood(addr: string) {
  const t = addr.split(/\s+/).filter(Boolean);
  const raw = t.find((x, i) => i >= 1 && /^[가-힣][가-힣0-9]*(동|읍|면|리|가)$/.test(x));
  const dong = raw?.replace(/\d+가$/, '').replace(/(\D)\d+동$/, '$1동');
  const gu = t.find((x, i) => i >= 1 && /(구|시|군)$/.test(x));
  if (dong) return gu ? `${gu} ${dong}` : dong;
  return gu ?? t.slice(0, 2).join(' ');
}

/** "음식점 > 양식 > 이탈리안" → "양식" / 카페는 "카페" */
function foodKind(category: string, group: string) {
  const parts = category.split('>').map((x) => x.trim());
  if (group === 'CE7' || parts[0] === '카페') return '카페·디저트';
  if (group !== 'FD6' && parts[0] !== '음식점') return null;
  return parts[1] || parts[0];
}

function top(map: Record<string, number>, n: number) {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

export function computeStats(records: DateRecord[]) {
  const hoods: Record<string, number> = {};
  const foods: Record<string, number> = {};
  const places: Record<string, { name: string; n: number }> = {};
  const weekday = [0, 0, 0, 0, 0, 0, 0];
  let costSum = 0;
  let costN = 0;
  let ratingSum = 0;
  let ratingN = 0;

  for (const r of records) {
    const seen = new Set<string>();
    const spots = r.spots ?? [];
    for (const p of spots) {
      const h = hood(p.address_name || p.road_address_name || '');
      if (h) seen.add(h);
      const k = foodKind(p.category_name || '', p.category_group_code || '');
      if (k) foods[k] = (foods[k] ?? 0) + 1;
      const key = p.id || p.place_name;
      places[key] = { name: p.place_name, n: (places[key]?.n ?? 0) + 1 };
    }
    if (!seen.size && r.region?.trim()) seen.add(r.region.trim());
    seen.forEach((h) => (hoods[h] = (hoods[h] ?? 0) + 1));

    for (const c of r.costs ?? []) {
      if (c.category === '식사' && c.label.trim() && !spots.length) foods[c.label.trim()] = (foods[c.label.trim()] ?? 0) + 1;
    }
    const t = costTotal(r);
    if (t > 0) {
      costSum += t;
      costN++;
    }
    if (r.rating > 0) {
      ratingSum += r.rating;
      ratingN++;
    }
    const d = new Date(r.date + 'T00:00:00');
    if (!isNaN(d.getTime())) weekday[d.getDay()]++;
  }

  // 최근 6개월 데이트 횟수
  const now = new Date();
  const months: { key: string; label: string; n: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({ key, label: `${d.getMonth() + 1}월`, n: records.filter((r) => r.date.startsWith(key)).length });
  }

  const revisits = Object.values(places)
    .filter((p) => p.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);

  return {
    total: records.length,
    hoods: top(hoods, 5),
    foods: top(foods, 5),
    avgCost: costN ? Math.round(costSum / costN) : 0,
    costN,
    costSum,
    avgRating: ratingN ? ratingSum / ratingN : 0,
    again: records.filter((r) => r.again).length,
    months,
    weekday,
    revisits,
    first: [...records].sort((a, b) => a.date.localeCompare(b.date))[0],
  };
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function StatsView({ records, anniv, onBackup }: { records: DateRecord[]; anniv: string; onBackup: () => void }) {
  const st = computeStats(records);
  const dday = daysSince(anniv);

  if (!records.length) {
    return (
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={s.h1}>우리 데이트 통계 📊</Text>
        <Text style={[s.sub, { textAlign: 'center', marginTop: 40, lineHeight: 20 }]}>
          아직 기록이 없어요.{'\n'}데이트를 기록하면 자주 가는 동네, 많이 먹은 음식,{'\n'}평균 데이트 비용을 그래프로 보여드려요.
        </Text>
        <BackupLink onPress={onBackup} />
      </ScrollView>
    );
  }

  const maxMonth = Math.max(1, ...st.months.map((m) => m.n));
  const maxDay = Math.max(1, ...st.weekday);
  const bestDay = st.weekday.indexOf(Math.max(...st.weekday));

  return (
    <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 40 }]}>
      <Text style={s.h1}>우리 데이트 통계 📊</Text>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Tile big={`${st.total}번`} small="함께한 데이트" />
        <Tile big={st.avgCost ? won(st.avgCost) : '-'} small="1회 평균 비용" />
        <Tile big={st.avgRating ? `★ ${st.avgRating.toFixed(1)}` : '-'} small="평균 별점" />
      </View>
      {dday && dday > 0 ? (
        <Text style={[s.sub, { marginTop: 8 }]}>
          사귄 지 {dday}일 · 평균 {Math.max(1, Math.round(dday / st.total))}일에 한 번 데이트했어요
          {st.again ? ` · 💗 다시 가고 싶은 데이트 ${st.again}번` : ''}
        </Text>
      ) : st.again ? (
        <Text style={[s.sub, { marginTop: 8 }]}>💗 다시 가고 싶은 데이트 {st.again}번</Text>
      ) : null}

      <Text style={s.h2}>📍 자주 가는 동네</Text>
      <View style={s.card}>
        {st.hoods.length ? (
          st.hoods.map(([name, n], i) => <BarRow key={name} rank={i + 1} label={name} value={n} max={st.hoods[0][1]} unit="번" />)
        ) : (
          <Empty text="기록에 장소나 지역을 넣으면 보여드려요" />
        )}
      </View>

      <Text style={s.h2}>🍽️ 많이 먹은 음식</Text>
      <View style={s.card}>
        {st.foods.length ? (
          st.foods.map(([name, n], i) => <BarRow key={name} rank={i + 1} label={name} value={n} max={st.foods[0][1]} unit="번" color="#FF9F43" />)
        ) : (
          <Empty text="맛집 검색에서 '기록'으로 남기면 음식 종류가 모여요" />
        )}
      </View>

      {st.revisits.length > 0 && (
        <>
          <Text style={s.h2}>🔁 또 간 단골집</Text>
          <View style={s.card}>
            {st.revisits.map((p) => (
              <View key={p.name} style={[s.row, { justifyContent: 'space-between', marginVertical: 4 }]}>
                <Text style={{ color: C.text, fontWeight: '600' }}>{p.name}</Text>
                <Text style={{ color: C.primary, fontWeight: '700' }}>{p.n}번</Text>
              </View>
            ))}
          </View>
        </>
      )}

      <Text style={s.h2}>📅 최근 6개월 데이트 횟수</Text>
      <View style={[s.card, { flexDirection: 'row', alignItems: 'flex-end', height: 150, gap: 8 }]}>
        {st.months.map((m, i) => (
          <View key={m.key} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Text style={{ fontSize: 10, color: C.sub, marginBottom: 2 }}>{m.n ? `${m.n}번` : ''}</Text>
            <View style={{ width: '70%', height: `${Math.max(2, (m.n / maxMonth) * 75)}%`, backgroundColor: i === 5 ? C.primary : C.primarySoft, borderRadius: 6 }} />
            <Text style={{ fontSize: 11, color: i === 5 ? C.primary : C.sub, marginTop: 4 }}>{m.label}</Text>
          </View>
        ))}
      </View>

      <Text style={s.h2}>🗓️ 데이트하는 요일</Text>
      <View style={[s.card, { flexDirection: 'row', alignItems: 'flex-end', height: 130, gap: 6 }]}>
        {st.weekday.map((n, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Text style={{ fontSize: 10, color: C.sub, marginBottom: 2 }}>{n || ''}</Text>
            <View style={{ width: '70%', height: `${Math.max(2, (n / maxDay) * 70)}%`, backgroundColor: i === bestDay && n ? C.primary : C.primarySoft, borderRadius: 6 }} />
            <Text style={{ fontSize: 11, color: i === 0 ? '#E5484D' : i === 6 ? '#3E63DD' : C.sub, marginTop: 4 }}>{DAYS[i]}</Text>
          </View>
        ))}
      </View>

      {st.costN > 0 && (
        <Text style={[s.sub, { marginTop: 12 }]}>
          지금까지 데이트에 쓴 돈 {won(st.costSum)} (비용을 적은 {st.costN}번 기준)
        </Text>
      )}
      {st.first && <Text style={[s.sub, { marginTop: 4 }]}>첫 기록: {st.first.date} {st.first.title}</Text>}

      <BackupLink onPress={onBackup} />
    </ScrollView>
  );
}

function BackupLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.btnGhost, { marginTop: 24 }]}>
      <Text style={s.btnGhostText}>💾 데이터 백업 · 복원</Text>
    </Pressable>
  );
}

function Tile({ big, small }: { big: string; small: string }) {
  return (
    <View style={[s.card, { flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6, marginBottom: 0 }]}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: C.primary }} numberOfLines={1} adjustsFontSizeToFit>
        {big}
      </Text>
      <Text style={{ fontSize: 11, color: C.sub, marginTop: 4 }}>{small}</Text>
    </View>
  );
}

function BarRow({ rank, label, value, max, unit, color = C.primary }: { rank: number; label: string; value: number; max: number; unit: string; color?: string }) {
  return (
    <View style={{ marginVertical: 6 }}>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={{ color: C.text, fontWeight: rank === 1 ? '800' : '600' }} numberOfLines={1}>
          {rank === 1 ? '👑 ' : `${rank}. `}
          {label}
        </Text>
        <Text style={{ color: C.sub }}>
          {value}
          {unit}
        </Text>
      </View>
      <View style={{ height: 8, backgroundColor: '#F1F1F4', borderRadius: 4, marginTop: 4 }}>
        <View style={{ width: `${(value / max) * 100}%`, height: 8, backgroundColor: color, borderRadius: 4, opacity: rank === 1 ? 1 : 0.6 }} />
      </View>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return <Text style={[s.sub, { textAlign: 'center', paddingVertical: 8 }]}>{text}</Text>;
}
