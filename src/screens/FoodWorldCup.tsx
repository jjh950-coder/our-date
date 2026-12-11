import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Chip } from '../Chip';
import { C, s } from '../theme';
import { PLAY_RAW } from '../playItems';
import { TRIP_RAW } from '../tripItems';
import type { SearchPreset } from './KakaoSearch';

export type Menu = { name: string; emoji: string; q: string; desc: string; group: string };

// [이름, 이모지, 검색어, 한마디]
const RAW: Record<string, [string, string, string, string][]> = {
  한식: [
    ['김치찌개', '🥘', '김치찌개', '밥도둑 국룰'],
    ['된장찌개', '🍲', '된장찌개', '구수한 집밥'],
    ['부대찌개', '🥘', '부대찌개', '라면사리 추가'],
    ['순두부찌개', '🌶️', '순두부찌개', '보글보글 얼큰'],
    ['비빔밥', '🍚', '비빔밥', '슥슥 비벼서'],
    ['불고기', '🍖', '불고기', '달짝지근'],
    ['갈비찜', '🍖', '갈비찜', '특별한 날엔'],
    ['감자탕', '🦴', '감자탕', '뼈 발라 먹는 재미'],
    ['삼계탕', '🐔', '삼계탕', '몸보신'],
    ['칼국수', '🍜', '칼국수', '바지락 듬뿍'],
    ['냉면', '🥶', '냉면', '시원하게 한 그릇'],
    ['국밥', '🍲', '국밥', '든든한 한 그릇'],
    ['보쌈', '🥬', '보쌈', '쌈 싸 먹는 맛'],
    ['족발', '🐷', '족발', '야식 끝판왕'],
    ['닭갈비', '🐔', '닭갈비', '볶음밥까지'],
    ['찜닭', '🍗', '찜닭', '당면 쫄깃'],
    ['닭볶음탕', '🍗', '닭볶음탕', '매콤 칼칼'],
    ['쭈꾸미', '🐙', '쭈꾸미', '불맛 매운맛'],
    ['낙지볶음', '🐙', '낙지볶음', '스트레스 풀리는 맛'],
    ['아구찜', '🐟', '아구찜', '콩나물 아삭'],
    ['한정식', '🍱', '한정식', '한 상 가득'],
    ['곰탕', '🥣', '곰탕', '뽀얀 국물'],
    ['수제비', '🥣', '수제비', '비 오는 날 생각나는'],
    ['전·막걸리', '🥞', '전 막걸리', '비 오는 날엔'],
  ],
  고기: [
    ['삼겹살', '🥓', '삼겹살', '지글지글 소주 한잔'],
    ['소고기', '🥩', '소고기', '오늘은 플렉스'],
    ['양념갈비', '🍖', '돼지갈비', '달달한 양념'],
    ['곱창', '🔥', '곱창', '고소한 곱'],
    ['막창', '🔥', '막창', '쫄깃쫄깃'],
    ['양꼬치', '🍢', '양꼬치', '칭따오 각'],
    ['닭꼬치', '🍢', '닭꼬치', '이자카야 감성'],
    ['오리고기', '🦆', '오리고기', '건강하게'],
    ['스테이크', '🥩', '스테이크', '기념일엔 고기'],
    ['바베큐', '🍖', '바베큐', '훈연 향 가득'],
  ],
  분식: [
    ['떡볶이', '🍢', '떡볶이', '맵단 국룰'],
    ['김밥', '🍙', '김밥', '소풍 기분'],
    ['라볶이', '🍜', '라볶이', '면이랑 떡이랑'],
    ['튀김·순대', '🍤', '분식', '떡볶이 짝꿍'],
    ['만두', '🥟', '만두', '군만두 찐만두'],
    ['핫도그', '🌭', '핫도그', '설탕 솔솔'],
  ],
  치킨피자: [
    ['치킨', '🍗', '치킨', '실패 없는 선택'],
    ['피자', '🍕', '피자', '치즈 쭉'],
    ['햄버거', '🍔', '수제버거', '수제버거 한입'],
    ['닭강정', '🍗', '닭강정', '달콤 바삭'],
  ],
  일식: [
    ['초밥', '🍣', '초밥', '오마카세 기분'],
    ['라멘', '🍥', '라멘', '진한 국물'],
    ['돈까스', '🍛', '돈까스', '바삭바삭'],
    ['우동', '🍜', '우동', '쫄깃한 면발'],
    ['소바', '🥢', '소바', '시원 깔끔'],
    ['규동·덮밥', '🍚', '덮밥', '한 그릇 뚝딱'],
    ['오코노미야키', '🥞', '오코노미야키', '가쓰오부시 춤춤'],
    ['텐동', '🍤', '텐동', '튀김 탑'],
    ['이자카야', '🏮', '이자카야', '하이볼 한잔'],
    ['장어덮밥', '🐍', '장어덮밥', '기력 충전'],
    ['스키야키', '🍲', '스키야키', '날계란 콕'],
  ],
  중식: [
    ['짜장면', '🍜', '짜장면', '이사 날의 맛'],
    ['짬뽕', '🌶️', '짬뽕', '얼큰 해물'],
    ['탕수육', '🍖', '탕수육', '부먹 찍먹?'],
    ['마라탕', '🌶️', '마라탕', '얼얼하게'],
    ['마라샹궈', '🌶️', '마라샹궈', '볶아서 더 얼얼'],
    ['훠궈', '🍲', '훠궈', '반반 냄비'],
    ['딤섬', '🥟', '딤섬', '한입에 쏙'],
    ['꿔바로우', '🍖', '꿔바로우', '쫀득 바삭'],
    ['양장피', '🥢', '양장피', '겨자 톡'],
  ],
  양식: [
    ['파스타', '🍝', '파스타', '분위기 내기엔 역시'],
    ['리조또', '🍚', '리조또', '크리미하게'],
    ['브런치', '🥞', '브런치', '느긋한 낮 데이트'],
    ['샌드위치', '🥪', '샌드위치', '가볍게 한입'],
    ['샐러드', '🥗', '샐러드', '가볍게'],
    ['감바스', '🦐', '감바스', '빵 찍어 먹기'],
    ['피쉬앤칩스', '🐟', '피쉬앤칩스', '영국 감성'],
    ['오믈렛·에그', '🍳', '에그 브런치', '몽글몽글'],
    ['와인바', '🍷', '와인바', '분위기 있는 밤'],
  ],
  아시안: [
    ['쌀국수', '🍜', '쌀국수', '뜨끈한 국물'],
    ['분짜', '🥢', '분짜', '새콤달콤'],
    ['반미', '🥖', '반미', '바삭한 바게트'],
    ['팟타이', '🍤', '팟타이', '태국 여행 기분'],
    ['똠얌꿍', '🍲', '똠얌꿍', '새콤 매콤'],
    ['푸팟퐁커리', '🦀', '푸팟퐁커리', '게살 듬뿍'],
    ['커리', '🍛', '인도 커리', '커리와 난'],
    ['타코', '🌮', '타코', '이국적인 한 끼'],
    ['부리또', '🌯', '부리또', '든든하게 한 손'],
    ['케밥', '🥙', '케밥', '터키 감성'],
    ['나시고렝', '🍳', '나시고렝', '인도네시아 볶음밥'],
  ],
  해산물: [
    ['회', '🐟', '횟집', '싱싱하게'],
    ['조개구이', '🐚', '조개구이', '바닷가 기분'],
    ['대게·킹크랩', '🦀', '대게', '오늘은 특별하게'],
    ['랍스터', '🦞', '랍스터', '플렉스 데이'],
    ['굴', '🦪', '굴', '겨울 제철'],
    ['해물찜', '🦑', '해물찜', '푸짐하게'],
    ['장어구이', '🐍', '장어구이', '힘이 불끈'],
    ['연어', '🍣', '연어', '부드럽게 사르르'],
  ],
  샤브전골: [
    ['샤브샤브', '🍲', '샤브샤브', '건강하게 퐁당'],
    ['밀푀유나베', '🥬', '밀푀유나베', '예쁘고 맛있게'],
    ['곱창전골', '🍲', '곱창전골', '얼큰 고소'],
  ],
};

const GROUP_LABEL: Record<string, string> = { 치킨피자: '치킨·피자·버거', 샤브전골: '샤브·전골' };

const build = (raw: typeof RAW): Menu[] => Object.entries(raw).flatMap(([group, list]) => list.map(([name, emoji, q, desc]) => ({ name, emoji, q, desc, group })));
export const MENUS: Menu[] = build(RAW);
export const PLAYS: Menu[] = build(PLAY_RAW);
export const TRIPS: Menu[] = build(TRIP_RAW);

export type CupKind = 'food' | 'play' | 'trip';
type SearchReq = Omit<SearchPreset, 'n'>;
type Action = { label: (n: string) => string; req: (m: Menu) => SearchReq };
type Pool = {
  items: Menu[];
  groups: string[];
  title: string;
  intro: string;
  ask: string;
  result: string;
  unit: string;
  actions: Action[];
};
const POOLS: Record<CupKind, Pool> = {
  food: {
    items: MENUS,
    groups: Object.keys(RAW),
    title: '음식 월드컵 🏆',
    intro: '뭐 먹을지 못 정할 때! 둘 중 하나씩 고르다 보면 오늘의 메뉴가 정해져요. 우승 메뉴로 근처 맛집도 바로 찾아 드려요.',
    ask: '둘 중 더 먹고 싶은 걸 골라요!',
    result: '🏆 오늘의 메뉴는',
    unit: '메뉴',
    actions: [
      { label: (n) => `📍 내 주변 ${n} 맛집 찾기`, req: (m) => ({ q: m.q, nearMe: true, cat: '음식점' }) },
      { label: (n) => `🔎 지역 골라서 ${n} 맛집 찾기`, req: (m) => ({ q: m.q, nearMe: false, cat: '음식점' }) },
    ],
  },
  play: {
    items: PLAYS,
    groups: Object.keys(PLAY_RAW),
    title: '데이트 월드컵 💕',
    intro: '오늘 뭐 하고 놀지 못 정할 때! 둘 중 하나씩 고르다 보면 오늘의 데이트가 정해져요. 우승한 데이트를 할 수 있는 곳도 바로 찾아 드려요.',
    ask: '둘 중 더 하고 싶은 걸 골라요!',
    result: '🏆 오늘의 데이트는',
    unit: '데이트',
    actions: [
      { label: (n) => `📍 내 주변 ${n} 찾기`, req: (m) => ({ q: m.q, nearMe: true, cat: '전체' }) },
      { label: (n) => `🔎 지역 골라서 ${n} 찾기`, req: (m) => ({ q: m.q, nearMe: false, cat: '전체' }) },
    ],
  },
  trip: {
    items: TRIPS,
    groups: Object.keys(TRIP_RAW),
    title: '여행지 월드컵 ✈️',
    intro: '이번 여행 어디로 갈지 못 정할 때! 둘 중 하나씩 고르다 보면 우리 여행지가 정해져요. 우승한 곳의 맛집, 가볼 만한 곳, 숙소도 바로 찾아 드려요.',
    ask: '둘 중 더 가고 싶은 곳을 골라요!',
    result: '✈️ 우리 다음 여행지는',
    unit: '여행지',
    actions: [
      { label: (n) => `🍽️ ${n} 맛집 찾기`, req: (m) => ({ q: '', area: m.q, nearMe: false, cat: '음식점' }) },
      { label: (n) => `📸 ${n} 가볼 만한 곳`, req: (m) => ({ q: '', area: m.q, nearMe: false, cat: '관광명소' }) },
      { label: (n) => `🏨 ${n} 숙소 찾기`, req: (m) => ({ q: '', area: m.q, nearMe: false, cat: '숙소' }) },
    ],
  },
};

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const roundName = (n: number) => (n === 2 ? '결승' : n === 4 ? '준결승' : `${n}강`);

type Size = 8 | 16 | 32 | 64;
const SIZES: Size[] = [64, 32, 16, 8];

export function FoodWorldCup({ onSearch }: { onSearch: (p: SearchReq) => void }) {
  const [kind, setKind] = useState<CupKind>('food');
  const pool = POOLS[kind];
  const MENUS = pool.items;
  const [size, setSize] = useState<Size>(64);
  const [showAll, setShowAll] = useState(false);
  const [round, setRound] = useState<Menu[] | null>(null); // 이번 라운드 참가자
  const [winners, setWinners] = useState<Menu[]>([]); // 다음 라운드 진출
  const [idx, setIdx] = useState(0); // 몇 번째 대결
  const [champ, setChamp] = useState<Menu | null>(null);
  const [path, setPath] = useState<{ round: string; win: Menu; lose: Menu }[]>([]);

  const start = () => {
    setRound(shuffle(MENUS).slice(0, Math.min(size, MENUS.length)));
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
        <Text style={[s.h1, { textAlign: 'center', marginTop: 10 }]}>{pool.result}</Text>
        <View style={[s.card, { alignItems: 'center', paddingVertical: 28, marginTop: 14, backgroundColor: C.primarySoft, borderColor: C.primarySoft }]}>
          <Text style={{ fontSize: 72 }}>{champ.emoji}</Text>
          <Text style={{ fontSize: 30, fontWeight: '900', color: C.primary, marginTop: 6 }}>{champ.name}</Text>
          <Text style={[s.sub, { marginTop: 6 }]}>🎉 {champ.desc}</Text>
          {final && <Text style={[s.sub, { marginTop: 10, fontSize: 12 }]}>결승에서 {final.lose.emoji} {final.lose.name}을(를) 이겼어요</Text>}
        </View>
        {pool.actions.map((a, i) => (
          <Pressable key={i} style={[i === 0 ? s.btn : s.btnGhost, { marginTop: 8 }]} onPress={() => onSearch(a.req(champ))}>
            <Text style={i === 0 ? s.btnText : s.btnGhostText}>{a.label(champ.name)}</Text>
          </Pressable>
        ))}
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
        <Text style={[s.sub, { textAlign: 'center', marginTop: 14 }]}>{pool.ask}</Text>
        <MenuCard m={a} onPress={() => pick(a, b)} />
        <Text style={{ textAlign: 'center', fontSize: 22, fontWeight: '900', color: C.primary, marginVertical: 4 }}>VS</Text>
        <MenuCard m={b} onPress={() => pick(b, a)} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.pad}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {(
          [
            ['food', '🍽️ 음식'],
            ['play', '💕 데이트'],
            ['trip', '✈️ 여행지'],
          ] as const
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => {
              setKind(k);
              setShowAll(false);
            }}
            style={{ flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center', borderWidth: 2, minWidth: 0, borderColor: kind === k ? C.primary : '#F0E6E9', backgroundColor: kind === k ? C.primarySoft : C.card }}
          >
            <Text numberOfLines={1} style={{ fontWeight: '800', fontSize: 15, color: kind === k ? C.primary : C.sub }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.h1}>{pool.title}</Text>
      <Text style={[s.sub, { marginTop: 4, lineHeight: 19 }]}>{pool.intro}</Text>
      <Text style={s.h2}>몇 강으로 할까요?</Text>
      <View style={s.wrap}>
        {SIZES.filter((n) => n <= MENUS.length).map((n) => (
          <Chip key={n} label={`${n}강${n === 64 ? ' (정통)' : n === 8 ? ' (빠르게)' : ''}`} active={size === n} onPress={() => setSize(n)} />
        ))}
      </View>
      <Text style={[s.sub, { marginTop: 10 }]}>
        {size}강은 {size - 1}번 고르면 끝나요 · {pool.unit} {MENUS.length}가지 중 {size}개를 무작위로 뽑아요
      </Text>
      <Pressable style={[s.btn, { marginTop: 12 }]} onPress={start}>
        <Text style={s.btnText}>{size}강 시작하기</Text>
      </Pressable>
      <Pressable onPress={() => setShowAll(!showAll)} style={{ marginTop: 18 }}>
        <Text style={{ color: C.primary, fontWeight: '700' }}>
          {showAll ? '▲' : '▼'} 전체 {pool.unit} {MENUS.length}가지 보기
        </Text>
      </Pressable>
      {showAll && (
        <View style={[s.card, { marginTop: 10 }]}>
          {pool.groups.map((g) => (
            <View key={g} style={{ marginBottom: 8 }}>
              <Text style={{ fontWeight: '700', color: C.text, marginBottom: 2 }}>{GROUP_LABEL[g] ?? g}</Text>
              <View style={s.wrap}>
                {MENUS.filter((m) => m.group === g).map((m) => (
                  <Text key={m.name} style={{ fontSize: 13, color: C.sub, marginRight: 10, marginVertical: 2 }}>
                    {m.emoji} {m.name}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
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
