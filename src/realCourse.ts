import { Area } from './AreaPicker';
import { Mood, Step, STEPS } from './data';
import { CategoryName, Coord, KakaoPlace, placeCoord, searchPlaces } from './kakao';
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

export type CourseStop = { step: Step; keyword: string; place: KakaoPlace; reviews?: number };

export type CourseOpts = { naver?: NaverKeys; onWarn?: (msg: string) => void };

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// 한 단계 장소 찾기: 앞 장소 근처(걸어갈 거리) → 안 되면 지역 전체 → 기본 키워드
export async function findStop(key: string, area: Area, mood: Mood | null, step: Step, prev: Coord | undefined, usedIds: string[], opts: CourseOpts = {}): Promise<CourseStop | null> {
  const plan = PLAN[step];
  const keyword = pick(plan.kw[mood ?? 'any']);
  const tries: { query: string; near?: Coord; radius?: number }[] = [];
  const areaQ = (kw: string) => (area.query ? `${area.query} ${kw}` : kw);
  if (prev) tries.push({ query: keyword, near: prev, radius: 1500 });
  if (prev) tries.push({ query: keyword, near: prev, radius: 4000 });
  if (area.near) tries.push({ query: keyword, near: area.near, radius: 5000 });
  else tries.push({ query: areaQ(keyword) });
  if (area.near) tries.push({ query: plan.fallback, near: area.near, radius: 5000 });
  else tries.push({ query: areaQ(plan.fallback) });

  for (const t of tries) {
    const r = await searchPlaces(key, t.query, plan.category, { near: t.near, radius: t.radius, size: 15 });
    const fresh = r.places.filter((p) => !usedIds.includes(p.id));
    if (!fresh.length) continue;
    const top = fresh.slice(0, 8);
    // 네이버 키가 있으면: 블로그 리뷰가 많은 상위 3곳 중에서 고르기
    if (hasNaver(opts.naver)) {
      try {
        const counts = await reviewCounts(opts.naver!, top);
        const ranked = [...top].sort((a, b) => (counts[b.id] ?? -1) - (counts[a.id] ?? -1));
        const chosen = pick(ranked.slice(0, 3));
        return { step, keyword, place: chosen, reviews: counts[chosen.id] };
      } catch (e) {
        opts.onWarn?.(e instanceof NaverError ? e.message : '리뷰 수를 못 가져와서 그냥 골랐어요.');
      }
    }
    return { step, keyword, place: pick(top) };
  }
  return null;
}

export async function buildCourse(key: string, area: Area, mood: Mood | null, opts: CourseOpts = {}): Promise<CourseStop[]> {
  const stops: CourseStop[] = [];
  let prev = area.near;
  for (const step of STEPS) {
    const stop = await findStop(key, area, mood, step, prev, stops.map((s) => s.place.id), opts);
    if (stop) {
      stops.push(stop);
      prev = placeCoord(stop.place);
    }
  }
  return stops;
}
