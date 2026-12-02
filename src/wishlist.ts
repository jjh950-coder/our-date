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
};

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
