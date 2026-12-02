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
};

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

  return { list, loaded, has, toggle, patch, remove, add };
}
