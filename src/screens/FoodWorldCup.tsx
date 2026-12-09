import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Chip } from '../Chip';
import { C, s } from '../theme';

export type Menu = { name: string; emoji: string; q: string; desc: string };

export const MENUS: Menu[] = [
  { name: '파스타', emoji: '🍝', q: '파스타', desc: '분위기 내기엔 역시' },
  { name: '초밥', emoji: '🍣', q: '초밥', desc: '오마카세 기분' },
  { name: '삼겹살', emoji: '🥓', q: '삼겹살', desc: '지글지글 소주 한잔' },
  { name: '치킨', emoji: '🍗', q: '치킨', desc: '실패 없는 선택' },
  { name: '피자', emoji: '🍕', q: '피자', desc: '치즈 쭉' },
  { name: '마라탕', emoji: '🌶️', q: '마라탕', desc: '얼얼하게' },
  { name: '쌀국수', emoji: '🍜', q: '쌀국수', desc: '뜨끈한 국물' },
  { name: '떡볶이', emoji: '🍢', q: '떡볶이', desc: '맵단 국룰' },
  { name: '햄버거', emoji: '🍔', q: '수제버거', desc: '수제버거 한입' },
  { name: '곱창', emoji: '🔥', q: '곱창', desc: '고소한 곱' },
  { name: '돈까스', emoji: '🍛', q: '돈까스', desc: '바삭바삭' },
  { name: '냉면', emoji: '🥶', q: '냉면', desc: '시원하게 한 그릇' },
  { name: '스테이크', emoji: '🥩', q: '스테이크', desc: '기념일엔 고기' },
  { name: '타코', emoji: '🌮', q: '타코', desc: '이국적인 한 끼' },
  { name: '라멘', emoji: '🍥', q: '라멘', desc: '진한 국물' },
  { name: '샤브샤브', emoji: '🍲', q: '샤브샤브', desc: '건강하게 퐁당' },
  { name: '족발·보쌈', emoji: '🐷', q: '족발', desc: '야식 끝판왕' },
  { name: '양꼬치', emoji: '🍢', q: '양꼬치', desc: '칭따오 각' },
  { name: '회', emoji: '🐟', q: '횟집', desc: '싱싱하게' },
  { name: '갈비', emoji: '🍖', q: '갈비', desc: '달달한 양념' },
  { name: '브런치', emoji: '🥞', q: '브런치', desc: '느긋한 낮 데이트' },
  { name: '커리', emoji: '🍛', q: '커리', desc: '인도 커리와 난' },
  { name: '딤섬', emoji: '🥟', q: '딤섬', desc: '한입에 쏙' },
  { name: '닭갈비', emoji: '🐔', q: '닭갈비', desc: '볶음밥까지' },
  { name: '우동', emoji: '🍜', q: '우동', desc: '쫄깃한 면발' },
  { name: '부대찌개', emoji: '🥘', q: '부대찌개', desc: '라면사리 추가' },
  { name: '샐러드', emoji: '🥗', q: '샐러드', desc: '가볍게' },
  { name: '와인바', emoji: '🍷', q: '와인바', desc: '분위기 있는 밤' },
];

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const roundName = (n: number) => (n === 2 ? '결승' : `${n}강`);

export function FoodWorldCup({ onSearch }: { onSearch: (m: Menu, nearMe: boolean) => void }) {
  const [size, setSize] = useState<8 | 16 | 32>(16);
  const [round, setRound] = useState<Menu[] | null>(null); // 이번 라운드 참가자
  const [winners, setWinners] = useState<Menu[]>([]); // 다음 라운드 진출
  const [idx, setIdx] = useState(0); // 몇 번째 대결
  const [champ, setChamp] = useState<Menu | null>(null);
  const [path, setPath] = useState<{ round: string; win: Menu; lose: Menu }[]>([]);

  const start = () => {
    const n = Math.min(size, MENUS.length >= 32 ? 32 : 16);
    setRound(shuffle(MENUS).slice(0, n));
    setWinners([]);
    setIdx(0);
    setChamp(null);
    setPath([]);
  };

  const pick = (w: Menu, l: Menu) => {
    if (!round) return;
    const next = [...winners, w];
    setPath((p) => [...p, { round: roundName(round.length), win: w, lose: l }]);
    if (idx + 1 < round.length / 2) {
      setWinners(next);
      setIdx(idx + 1);
    } else if (next.length === 1) {
      setChamp(next[0]);
      setRound(null);
    } else {
      setRound(next);
      setWinners([]);
      setIdx(0);
    }
  };

  if (champ) {
    const final = path[path.length - 1];
    return (
      <ScrollView contentContainerStyle={[s.pad, { alignItems: 'stretch' }]}>
        <Text style={[s.h1, { textAlign: 'center', marginTop: 10 }]}>🏆 오늘의 메뉴는</Text>
        <View style={[s.card, { alignItems: 'center', paddingVertical: 28, marginTop: 14, backgroundColor: C.primarySoft, borderColor: C.primarySoft }]}>
          <Text style={{ fontSize: 72 }}>{champ.emoji}</Text>
          <Text style={{ fontSize: 30, fontWeight: '900', color: C.primary, marginTop: 6 }}>{champ.name}</Text>
          <Text style={[s.sub, { marginTop: 6 }]}>🎉 {champ.desc}</Text>
          {final && <Text style={[s.sub, { marginTop: 10, fontSize: 12 }]}>결승에서 {final.lose.emoji} {final.lose.name}을(를) 이겼어요</Text>}
        </View>
        <Pressable style={[s.btn, { marginTop: 8 }]} onPress={() => onSearch(champ, true)}>
          <Text style={s.btnText}>📍 내 주변 {champ.name} 맛집 찾기</Text>
        </Pressable>
        <Pressable style={[s.btnGhost, { marginTop: 8 }]} onPress={() => onSearch(champ, false)}>
          <Text style={s.btnGhostText}>🔎 지역 골라서 {champ.name} 맛집 찾기</Text>
        </Pressable>
        <Pressable style={{ marginTop: 16, alignItems: 'center' }} onPress={start}>
          <Text style={{ color: C.primary, fontWeight: '700' }}>↻ 한 판 더</Text>
        </Pressable>
        <Pressable style={{ marginTop: 10, alignItems: 'center' }} onPress={() => setChamp(null)}>
          <Text style={{ color: C.sub }}>처음으로</Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (round) {
    const a = round[idx * 2];
    const b = round[idx * 2 + 1];
    const total = round.length / 2;
    return (
      <ScrollView contentContainerStyle={s.pad}>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={s.h1}>
            🏆 {roundName(round.length)} {round.length > 2 ? <Text style={{ fontSize: 16, color: C.sub }}>{idx + 1}/{total}</Text> : null}
          </Text>
          <Pressable onPress={() => setRound(null)} hitSlop={10}>
            <Text style={{ color: C.sub }}>그만하기</Text>
          </Pressable>
        </View>
        <View style={{ height: 6, backgroundColor: '#F1F1F4', borderRadius: 3, marginTop: 10 }}>
          <View style={{ width: `${(idx / total) * 100}%`, height: 6, backgroundColor: C.primary, borderRadius: 3 }} />
        </View>
        <Text style={[s.sub, { textAlign: 'center', marginTop: 14 }]}>둘 중 더 먹고 싶은 걸 골라요!</Text>
        <MenuCard m={a} onPress={() => pick(a, b)} />
        <Text style={{ textAlign: 'center', fontSize: 22, fontWeight: '900', color: C.primary, marginVertical: 4 }}>VS</Text>
        <MenuCard m={b} onPress={() => pick(b, a)} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.pad}>
      <Text style={s.h1}>음식 월드컵 🏆</Text>
      <Text style={[s.sub, { marginTop: 4, lineHeight: 19 }]}>뭐 먹을지 못 정할 때! 둘 중 하나씩 고르다 보면 오늘의 메뉴가 정해져요. 우승 메뉴로 근처 맛집도 바로 찾아 드려요.</Text>
      <Text style={s.h2}>몇 강으로 할까요?</Text>
      <View style={s.wrap}>
        {([8, 16, 32] as const)
          .filter((n) => n <= MENUS.length)
          .map((n) => (
            <Chip key={n} label={`${n}강`} active={size === n} onPress={() => setSize(n)} />
          ))}
      </View>
      <View style={[s.card, { marginTop: 16 }]}>
        <View style={s.wrap}>
          {MENUS.map((m) => (
            <Text key={m.name} style={{ fontSize: 13, color: C.sub, marginRight: 10, marginVertical: 3 }}>
              {m.emoji} {m.name}
            </Text>
          ))}
        </View>
        <Text style={[s.sub, { fontSize: 12, marginTop: 8 }]}>이 중에서 {size}개를 무작위로 뽑아요</Text>
      </View>
      <Pressable style={[s.btn, { marginTop: 8 }]} onPress={start}>
        <Text style={s.btnText}>시작하기</Text>
      </Pressable>
    </ScrollView>
  );
}

function MenuCard({ m, onPress }: { m: Menu; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        { alignItems: 'center', paddingVertical: 26, marginTop: 10, marginBottom: 6, borderWidth: 2, borderColor: pressed ? C.primary : '#F0E6E9', backgroundColor: pressed ? C.primarySoft : C.card },
      ]}
    >
      <Text style={{ fontSize: 60 }}>{m.emoji}</Text>
      <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, marginTop: 6 }}>{m.name}</Text>
      <Text style={[s.sub, { marginTop: 4 }]}>{m.desc}</Text>
    </Pressable>
  );
}
