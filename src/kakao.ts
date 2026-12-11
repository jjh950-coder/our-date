import { Linking } from 'react-native';

// 카카오 로컬 API (장소 검색) https://developers.kakao.com/docs/latest/ko/local/dev-guide
export type KakaoPlace = {
  id: string;
  place_name: string;
  category_name: string;
  category_group_code: string;
  phone: string;
  address_name: string;
  road_address_name: string;
  x: string; // 경도
  y: string; // 위도
  place_url: string;
  distance: string;
};

export type KakaoResult = { places: KakaoPlace[]; isEnd: boolean; total: number };

// .env 파일에 EXPO_PUBLIC_KAKAO_REST_KEY=... 로 넣어도 되고, 앱 설정 칸에 입력해도 됩니다.
export const ENV_KEY = process.env.EXPO_PUBLIC_KAKAO_REST_KEY ?? '';

export const CATEGORY = { 전체: '', 음식점: 'FD6', 카페: 'CE7', 관광명소: 'AT4', 문화시설: 'CT1', 숙소: 'AD5' } as const;
export type CategoryName = keyof typeof CATEGORY;

export class KakaoError extends Error {}

export type Coord = { x: number; y: number }; // x=경도, y=위도

export type SearchOpts = { page?: number; size?: number; near?: Coord; radius?: number; sort?: 'accuracy' | 'distance' };

async function kakaoGet(key: string, path: string, params: URLSearchParams) {
  let res: Response;
  try {
    res = await fetch(`https://dapi.kakao.com${path}?${params}`, {
      headers: { Authorization: `KakaoAK ${key.trim()}` },
    });
  } catch {
    throw new KakaoError('인터넷 연결을 확인해 주세요.');
  }
  if (res.status === 401) throw new KakaoError('REST API 키가 올바르지 않아요. 설정에서 다시 확인해 주세요.');
  if (res.status === 403) throw new KakaoError('카카오 개발자 사이트에서 이 앱의 "카카오맵" 사용 설정을 켜 주세요.');
  if (!res.ok) throw new KakaoError(`검색에 실패했어요 (${res.status}).`);
  return res.json();
}

export async function searchPlaces(key: string, query: string, category: CategoryName | '', pageOrOpts: number | SearchOpts = 1): Promise<KakaoResult> {
  const o: SearchOpts = typeof pageOrOpts === 'number' ? { page: pageOrOpts } : pageOrOpts;
  const params = new URLSearchParams({ query, page: String(o.page ?? 1), size: String(o.size ?? 15) });
  if (category && CATEGORY[category]) params.set('category_group_code', CATEGORY[category]);
  if (o.near) {
    params.set('x', String(o.near.x));
    params.set('y', String(o.near.y));
    params.set('radius', String(Math.min(o.radius ?? 3000, 20000)));
    params.set('sort', o.sort ?? 'accuracy');
  }
  const json = await kakaoGet(key, '/v2/local/search/keyword.json', params);
  return {
    places: json.documents ?? [],
    isEnd: json.meta?.is_end ?? true,
    total: json.meta?.pageable_count ?? 0,
  };
}

// 좌표 → "성동구 성수동1가" 같은 동네 이름
export async function regionName(key: string, c: Coord): Promise<string> {
  const json = await kakaoGet(key, '/v2/local/geo/coord2regioncode.json', new URLSearchParams({ x: String(c.x), y: String(c.y) }));
  const d = (json.documents ?? []).find((x: any) => x.region_type === 'H') ?? json.documents?.[0];
  return d ? [d.region_1depth_name, d.region_2depth_name, d.region_3depth_name].filter(Boolean).join(' ') : '';
}

export function placeCoord(p: KakaoPlace): Coord {
  return { x: parseFloat(p.x), y: parseFloat(p.y) };
}

// 두 좌표 사이 거리(m)
export function distanceM(a: Coord, b: Coord) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.y - a.y);
  const dLng = toRad(b.x - a.x);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.y)) * Math.cos(toRad(b.y)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// 직선거리로 어림잡은 이동 시간 (실제 길은 조금 더 돌아가니 1.3~1.4배)
export function walkMinutes(m: number) {
  return Math.max(1, Math.round((m * 1.3) / 75)); // 시속 4.5km
}
export function driveMinutes(m: number) {
  const speed = m < 3000 ? 250 : 400; // 시내 짧은 거리 시속 15km, 그 외 24km
  return Math.max(3, Math.round((m * 1.4) / speed) + 3); // 주차·신호 3분
}

export function formatDist(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`;
}

// 키 없이도 동작하는 카카오맵 링크
export function openKakaoSearch(query: string) {
  Linking.openURL(`https://map.kakao.com/link/search/${encodeURIComponent(query)}`);
}

export function openPlace(p: KakaoPlace) {
  Linking.openURL(p.place_url || `https://map.kakao.com/link/map/${encodeURIComponent(p.place_name)},${p.y},${p.x}`);
}

export function openDirections(p: KakaoPlace) {
  Linking.openURL(`https://map.kakao.com/link/to/${encodeURIComponent(p.place_name)},${p.y},${p.x}`);
}

export function shortCategory(c: string) {
  const parts = c.split('>').map((x) => x.trim());
  return parts.slice(-2).join(' · ');
}
