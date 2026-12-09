import { Area } from './AreaPicker';
import { Mood, Step, STEPS } from './data';
import { CategoryName, Coord, distanceM, KakaoPlace, placeCoord, searchPlaces } from './kakao';
import { hasNaver, NaverError, NaverKeys, reviewCounts } from './naver';

type MoodKey = Mood | 'any';

const PLAN: Record<Step, { category: CategoryName | ''; fallback: string; kw: Record<MoodKey, string[]> }> = {
  카페: {
    category: '카페',
    fallback: '카페',
    kw: {
      any: ['카페', '디저트 카페', '베이커리 카페'],
      감성: ['감성 카페', '루프탑 카페', '디저트 카페'],
      활동적: ['카페', '베이커리'],
      실내: ['카페', '북카페'],
      저예산: ['카페'],
    },
  },
  놀거리: {
    category: '',
    fallback: '공원',
    kw: {
      any: ['공방', '전시', '공원', '방탈출', '보드게임카페', '볼링장', '소품샵'],
      감성: ['전시', '미술관', '공방', '소품샵'],
      활동적: ['공원', '볼링장', '클라이밍', '오락실'],
      실내: ['방탈출', '보드게임카페', '영화관', '공방', '오락실'],
      저예산: ['공원', '산책로', '소품샵', '시장'],
    },
  },
  식사: {
    category: '음식점',
    fallback: '맛집',
    kw: {
      any: ['맛집', '파스타', '고기', '초밥', '양식'],
      감성: ['파스타', '레스토랑', '오마카세', '이탈리안'],
      활동적: ['고기', '맛집', '치킨'],
      실내: ['맛집', '파스타', '초밥'],
      저예산: ['맛집', '분식', '국밥', '칼국수'],
    },
  },
  밤: {
    category: '',
    fallback: '술집',
    kw: {
      any: ['야경', '와인바', '칵테일바', '노래방', '산책로'],
      감성: ['야경', '와인바', '전망대', '칵테일바'],
      활동적: ['노래방', '볼링장', '포차'],
      실내: ['와인바', '칵테일바', '이자카야'],
      저예산: ['야경', '공원', '포차'],
    },
  },
};

export type Tier = 'normal' | 'cheap';

export type CourseStop = { step: Step; keyword: string; place: KakaoPlace; reviews?: number; again?: string; tier?: Tier };

export type CourseOpts = {
  naver?: NaverKeys;
  onWarn?: (msg: string) => void;
  again?: KakaoPlace[]; // 다시 가고 싶다고 표시한 곳들
  tiers?: Partial<Record<Step, Tier>>; // 예산 때문에 싼 곳으로 바꿀 단계
  steps?: Step[]; // 예산 때문에 뺀 단계가 있으면
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const norm = (s: string) => s.replace(/\s/g, '');
const lastCat = (c: string) => c.split('>').pop()?.trim() ?? '';
const STEP_GROUP: Partial<Record<Step, string>> = { 카페: 'CE7', 식사: 'FD6' };

// 다시 가고 싶은 곳과 얼마나 닮았나 (점수, 이유)
export function againScore(p: KakaoPlace, again: KakaoPlace[] = []): { score: number; reason?: string } {
  let best = { score: 0, reason: undefined as string | undefined };
  for (const a of again) {
    let score = 0;
    let reason: string | undefined;
    const d = distanceM(placeCoord(p), placeCoord(a));
    const sameCat = lastCat(p.category_name) && lastCat(p.category_name) === lastCat(a.category_name);
    if (p.id === a.id || norm(p.place_name) === norm(a.place_name)) {
      score = 3;
      reason = '💗 다시 가고 싶다고 한 곳';
    } else if (sameCat && d < 3000) {
      score = 2;
      reason = `💗 다시 가고 싶은 "${a.place_name}"과 비슷한 곳`;
    } else if (d < 1500) {
      score = 1;
      reason = `💗 다시 가고 싶은 "${a.place_name}" 근처`;
    } else if (sameCat) {
      score = 1;
      reason = `💗 다시 가고 싶은 "${a.place_name}"과 같은 종류`;
    }
    if (score > best.score) best = { score, reason };
  }
  return best;
}

// 한 단계 장소 찾기: 앞 장소 근처(걸어갈 거리) → 안 되면 지역 전체 → 기본 키워드
export async function findStop(key: string, area: Area, mood: Mood | null, step: Step, prev: Coord | undefined, usedIds: string[], opts: CourseOpts = {}): Promise<CourseStop | null> {
  const plan = PLAN[step];
  const tier: Tier = opts.tiers?.[step] ?? 'normal';
  const keyword = pick(plan.kw[tier === 'cheap' ? '저예산' : (mood ?? 'any')]);
  const tries: { query: string; near?: Coord; radius?: number }[] = [];
  const areaQ = (kw: string) => (area.query ? `${area.query} ${kw}` : kw);
  if (prev) tries.push({ query: keyword, near: prev, radius: 1500 });
  if (prev) tries.push({ query: keyword, near: prev, radius: 4000 });
  if (area.near) tries.push({ query: keyword, near: area.near, radius: 5000 });
  else tries.push({ query: areaQ(keyword) });
  if (area.near) tries.push({ query: plan.fallback, near: area.near, radius: 5000 });
  else tries.push({ query: areaQ(plan.fallback) });

  // 근처에 있는 "다시 가고 싶은 곳"(같은 종류)도 후보에 넣기
  const group = STEP_GROUP[step];
  const againNear = (opts.again ?? []).filter(
    (a) => group && a.category_group_code === group && !usedIds.includes(a.id) && (!prev || distanceM(prev, placeCoord(a)) < 1500),
  );

  for (const t of tries) {
    const r = await searchPlaces(key, t.query, plan.category, { near: t.near, radius: t.radius, size: 15 });
    const fresh = r.places.filter((p) => !usedIds.includes(p.id));
    if (!fresh.length && !againNear.length) continue;
    const top = [...againNear, ...fresh.filter((p) => !againNear.some((a) => a.id === p.id)).slice(0, 8)];

    let counts: Record<string, number> = {};
    // 네이버 키가 있으면 블로그 리뷰 수도 참고
    if (hasNaver(opts.naver)) {
      try {
        counts = await reviewCounts(opts.naver!, top);
      } catch (e) {
        opts.onWarn?.(e instanceof NaverError ? e.message : '리뷰 수를 못 가져와서 그냥 골랐어요.');
      }
    }
    const scored = top.map((p) => ({ p, ...againScore(p, opts.again) }));
    const bestAgain = Math.max(0, ...scored.map((x) => x.score));
    let pool = scored;
    if (bestAgain > 0) pool = scored.filter((x) => x.score === bestAgain);
    pool = [...pool].sort((a, b) => (counts[b.p.id] ?? -1) - (counts[a.p.id] ?? -1));
    const useTop = bestAgain > 0 || Object.keys(counts).length > 0;
    const chosen = pick(useTop ? pool.slice(0, 3) : pool);
    return { step, keyword, place: chosen.p, reviews: counts[chosen.p.id], again: chosen.reason, tier };
  }
  return null;
}

export async function buildCourse(key: string, area: Area, mood: Mood | null, opts: CourseOpts = {}): Promise<CourseStop[]> {
  const stops: CourseStop[] = [];
  let prev = area.near;
  for (const step of opts.steps ?? STEPS) {
    const stop = await findStop(key, area, mood, step, prev, stops.map((s) => s.place.id), opts);
    if (stop) {
      stops.push(stop);
      prev = placeCoord(stop.place);
    }
  }
  return stops;
}
