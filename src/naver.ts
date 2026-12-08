import { Linking } from 'react-native';
import { KakaoPlace } from './kakao';

// 네이버 검색 API(블로그)로 "동네 + 가게 이름" 블로그 글 수 = 리뷰가 얼마나 많은지의 기준
// NAVER API HUB(네이버 클라우드) 블로그 검색: https://api.ncloud-docs.com/docs/naver-api-hub-search-blog
export type NaverKeys = { id: string; secret: string };
export const EMPTY_NAVER: NaverKeys = { id: '', secret: '' };
export const hasNaver = (k: NaverKeys | null | undefined) => !!(k && k.id.trim() && k.secret.trim());

export class NaverError extends Error {}

// "성수동2가" → "성수", "서교동" → "서교"
function shortDong(token: string) {
  let t = token.replace(/\d+가$/, '').replace(/제?\d+동$/, '동');
  if (t.length > 2) t = t.replace(/(동|읍|면|리|로|길)$/, '');
  return t;
}

export function reviewQuery(p: KakaoPlace) {
  const parts = (p.address_name || '').split(' ');
  const area = parts[2] ? shortDong(parts[2]) : parts[1] ?? '';
  return area && !p.place_name.includes(area) ? `${area} ${p.place_name}` : p.place_name;
}

const cache = new Map<string, number>();

export async function blogCount(keys: NaverKeys, query: string): Promise<number> {
  if (cache.has(query)) return cache.get(query)!;
  let res: Response;
  try {
    res = await fetch(`https://naverapihub.apigw.ntruss.com/search/v1/blog?display=1&format=json&query=${encodeURIComponent(query)}`, {
      headers: { 'X-NCP-APIGW-API-KEY-ID': keys.id.trim(), 'X-NCP-APIGW-API-KEY': keys.secret.trim() },
    });
  } catch {
    throw new NaverError('인터넷 연결을 확인해 주세요.');
  }
  if (res.status === 401) throw new NaverError('네이버 Client ID/Secret이 올바르지 않아요. 키 설정을 확인해 주세요.');
  if (res.status === 403) throw new NaverError('NAVER API HUB의 Application에서 "블로그 검색" API를 선택했는지 확인해 주세요.');
  if (res.status === 429) throw new NaverError('오늘 네이버 검색 사용량을 다 썼어요. 내일 다시 리뷰 수가 보여요.');
  if (!res.ok) throw new NaverError(`네이버 검색에 실패했어요 (${res.status}).`);
  const json = await res.json();
  const n = Number(json.total) || 0;
  cache.set(query, n);
  return n;
}

// 여러 장소의 리뷰 수를 한꺼번에 (실패한 곳은 빠짐)
export async function reviewCounts(keys: NaverKeys, places: KakaoPlace[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  let firstError: unknown = null;
  await Promise.all(
    places.map(async (p) => {
      try {
        out[p.id] = await blogCount(keys, reviewQuery(p));
      } catch (e) {
        firstError ??= e;
      }
    }),
  );
  if (firstError && Object.keys(out).length === 0) throw firstError;
  return out;
}

export function formatCount(n: number) {
  if (n >= 10000) return `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만`;
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 네이버 지도에서 평점·리뷰 보기 (앱 있으면 앱, 없으면 웹)
export async function openNaver(p: KakaoPlace | { place_name: string; address_name?: string }) {
  const parts = (p.address_name || '').split(' ');
  const q = `${parts[1] ?? ''} ${p.place_name}`.trim();
  const app = `nmap://search?query=${encodeURIComponent(q)}&appname=com.ourdate.app`;
  try {
    await Linking.openURL(app);
  } catch {
    Linking.openURL(`https://m.map.naver.com/search2/search.naver?query=${encodeURIComponent(q)}`);
  }
}
