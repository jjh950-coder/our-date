import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { RESTAURANTS } from './data';
import { KakaoPlace, shortCategory } from './kakao';

// 가고 싶은 곳(찜) 목록
export type WishItem = {
  id: string; // 카카오 장소 id 또는 'sample-r1', 'memo-123'
  name: string;
  category: string;
  address: string;
  place?: KakaoPlace; // 카카오에서 찜한 경우 (지도·길찾기·근처 코스용)
  memo: string;
  addedAt: string;
  visitedAt?: string; // 다녀온 날
  link?: string; // 인스타·블로그 등 원본 링크
  folder?: string; // 직접 고른 지역 폴더 (없으면 주소로 자동)
};

/** 시·도 이름 정리: 서울특별시 → 서울 */
export const PROVINCES = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
const PROVINCE_ALIAS: Record<string, string> = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산',
  세종특별자치시: '세종', 경기도: '경기', 강원도: '강원', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전라북도: '전북',
  전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주', 제주도: '제주',
};
export const NO_REGION = '지역 미정';

function normProvince(tok: string) {
  if (PROVINCES.includes(tok)) return tok;
  return PROVINCE_ALIAS[tok] ?? null;
}

/** 큰 도시(특별·광역시)는 도시 이름이 폴더, 그 안을 구별로 */
const METRO = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종'];

/** 수원시 → 수원, 가평군 → 가평 */
function cityName(tok: string) {
  return tok.length > 2 ? tok.replace(/(시|군)$/, '') : tok;
}

/**
 * 찜한 곳의 지역 폴더: 시·군 단위
 * 예) 경기 가평군 → 가평 / 경기 고양시 일산동구 → 일산 / 경기 고양시 덕양구 → 고양 / 서울 마포구 → 서울(마포구)
 */
export function autoRegion(addr: string): { folder: string; sub: string } {
  const toks = addr.split(/\s+/).filter(Boolean);
  const prov = toks[0] ? normProvince(toks[0]) : null;
  if (!prov) return { folder: NO_REGION, sub: '' };
  if (METRO.includes(prov)) {
    const gu = toks[1] && /(구|군)$/.test(toks[1]) ? toks[1] : '';
    return { folder: prov, sub: gu };
  }
  const city = toks[1] && /(시|군)$/.test(toks[1]) ? toks[1] : '';
  if (!city) return { folder: prov, sub: '' };
  const next = toks[2] ?? '';
  if (city === '고양시' && /^일산/.test(next)) return { folder: '일산', sub: next };
  const sub = /(구|읍|면|동|가)$/.test(next) && !/\d/.test(next.replace(/\d+가$/, '')) ? next.replace(/\d+가$/, '') : '';
  return { folder: cityName(city), sub };
}

export function wishRegion(w: WishItem): { folder: string; sub: string } {
  const addr = w.place?.address_name || w.place?.road_address_name || w.address || '';
  const auto = autoRegion(addr);
  if (w.folder) return { folder: w.folder, sub: w.folder === auto.folder ? auto.sub : '' };
  return auto;
}

// 공유받은 글에서 링크와 장소 이름 추측
export function parseShared(text: string): { link: string; name: string } {
  const link = text.match(/https?:\/\/[^\s]+/)?.[0] ?? '';
  const lines = text
    .split('\n')
    .map((l) => l.replace(/https?:\/\/[^\s]+/g, '').replace(/\[[^\]]*\]/g, '').trim())
    .filter((l) => l && l.length <= 40);
  return { link, name: lines[0] ?? '' };
}

export function linkSource(link: string) {
  if (/instagram\.com|instagr\.am/.test(link)) return '인스타';
  if (/naver\.(me|com)/.test(link)) return '네이버';
  if (/kakao\.com|kko\.to/.test(link)) return '카카오맵';
  if (/youtu\.?be/.test(link)) return '유튜브';
  if (/tiktok\.com/.test(link)) return '틱톡';
  return '링크';
}

const KEY = 'wishlist';

export function wishFromPlace(p: KakaoPlace): WishItem {
  return {
    id: p.id,
    name: p.place_name,
    category: shortCategory(p.category_name),
    address: p.road_address_name || p.address_name,
    place: p,
    memo: '',
    addedAt: new Date().toISOString(),
  };
}

// 예전 버전의 찜(kakaoFavs, favs)을 한 번만 옮겨오기
async function loadWithMigration(): Promise<WishItem[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw != null) return JSON.parse(raw);
  const items: WishItem[] = [];
  try {
    const kf: KakaoPlace[] = JSON.parse((await AsyncStorage.getItem('kakaoFavs')) ?? '[]');
    items.push(...kf.map(wishFromPlace));
    const sf: string[] = JSON.parse((await AsyncStorage.getItem('favs')) ?? '[]');
    for (const id of sf) {
      const r = RESTAURANTS.find((x) => x.id === id);
      if (r) items.push({ id: `sample-${r.id}`, name: r.name, category: r.food, address: r.region, memo: '', addedAt: new Date().toISOString() });
    }
  } catch {}
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
  return items;
}

export function useWishlist() {
  const [list, setList] = useState<WishItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadWithMigration()
      .then(setList)
      .finally(() => setLoaded(true));
  }, []);

  const update = useCallback((fn: (prev: WishItem[]) => WishItem[]) => {
    setList((prev) => {
      const v = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(v)).catch(() => {});
      return v;
    });
  }, []);

  const has = (id: string) => list.some((w) => w.id === id);
  const toggle = (item: WishItem) => update((l) => (l.some((w) => w.id === item.id) ? l.filter((w) => w.id !== item.id) : [item, ...l]));
  const patch = (id: string, p: Partial<WishItem>) => update((l) => l.map((w) => (w.id === id ? { ...w, ...p } : w)));
  const remove = (id: string) => update((l) => l.filter((w) => w.id !== id));
  const add = (item: WishItem) => update((l) => (l.some((w) => w.id === item.id) ? l : [item, ...l]));
  // 같은 장소면 링크·메모를 합치고 맨 위로
  const upsert = (item: WishItem) =>
    update((l) => {
      const old = l.find((w) => w.id === item.id);
      const merged = old ? { ...old, ...item, link: item.link || old.link, memo: item.memo || old.memo, addedAt: old.addedAt } : item;
      return [merged, ...l.filter((w) => w.id !== item.id)];
    });

  return { list, loaded, has, toggle, patch, remove, add, upsert };
}
