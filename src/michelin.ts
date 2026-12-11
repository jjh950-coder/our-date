import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { KakaoPlace, searchPlaces } from './kakao';
import { MICHELIN, MichelinEntry, MichelinGrade } from './michelinData';

export { MICHELIN };
export type { MichelinEntry, MichelinGrade };

export const GRADE_LABEL: Record<string, string> = {
  '3': '⭐⭐⭐ 3스타',
  '2': '⭐⭐ 2스타',
  '1': '⭐ 1스타',
  bib: '😋 빕 구르망',
  sel: '🍴 미쉐린 가이드',
};
export const GRADE_SHORT: Record<string, string> = {
  '3': '미쉐린 ⭐⭐⭐',
  '2': '미쉐린 ⭐⭐',
  '1': '미쉐린 ⭐',
  bib: '빕 구르망 😋',
  sel: '미쉐린 가이드 🍴',
};
export const GRADE_ORDER: MichelinGrade[] = [3, 2, 1, 'bib', 'sel'];

/** 이름 비교용: 공백·기호 빼고 소문자 */
export function norm(s: string) {
  return s.toLowerCase().replace(/[\s·.,'’&()\-_/]/g, '');
}

const CITY_PREFIX: Record<string, string[]> = { 서울: ['서울'], 부산: ['부산'] };

// 이름으로 찾기 (같은 이름이 서울·부산에 다 있을 수 있어서 목록)
const byName = new Map<string, MichelinEntry[]>();
for (const e of MICHELIN) {
  const k = norm(e.name);
  byName.set(k, [...(byName.get(k) ?? []), e]);
}

// 카카오 장소 id → 미쉐린 (미쉐린 목록 화면에서 찾아 둔 결과)
type Resolved = Record<string, KakaoPlace | null>;
let resolved: Resolved = {};
const byPlaceId = new Map<string, MichelinEntry>();
const listeners = new Set<() => void>();
let loaded = false;
const STORE = 'michelinPlaces.v1';

function index() {
  byPlaceId.clear();
  for (const e of MICHELIN) {
    const p = resolved[e.key];
    if (p) byPlaceId.set(p.id, e);
  }
  listeners.forEach((f) => f());
}

export async function loadMichelin() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORE);
    if (raw) resolved = JSON.parse(raw);
  } catch {}
  index();
}

function save() {
  AsyncStorage.setItem(STORE, JSON.stringify(resolved)).catch(() => {});
}

/** 짧고 흔한 이름(예: 온, 두리, 만두집)은 이름만으로 판단하지 않아요 */
function nameIsDistinct(n: string) {
  return n.length >= 4;
}

/**
 * 카카오 장소가 미쉐린 식당인지 확인.
 * 1) 미쉐린 목록에서 찾아 둔 장소 id와 같으면 확실
 * 2) 아니면 이름이 정확히 같고(또는 "본점"만 붙은 경우) 같은 도시 + 음식점/카페일 때만
 */
export function michelinOf(p: { id?: string; place_name: string; address_name?: string; road_address_name?: string; category_group_code?: string } | null | undefined): MichelinEntry | null {
  if (!p) return null;
  if (p.id && byPlaceId.has(p.id)) return byPlaceId.get(p.id)!;
  if (p.category_group_code && p.category_group_code !== 'FD6' && p.category_group_code !== 'CE7') return null;
  let n = norm(p.place_name);
  if (n.endsWith('본점')) n = n.slice(0, -2);
  const cands = byName.get(n);
  if (!cands || !nameIsDistinct(n)) return null;
  const addr = p.address_name || p.road_address_name || '';
  const hit = cands.find((e) => CITY_PREFIX[e.city].some((c) => addr.startsWith(c)));
  if (!hit) return null;
  // 미쉐린 목록에서 다른 지점을 이미 찾아 뒀다면 그 지점만 인정
  const r = resolved[hit.key];
  if (r && p.id && r.id !== p.id) return null;
  return hit;
}

/** 배지가 새로 찾아질 때 화면을 다시 그리도록 */
export function useMichelinVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    loadMichelin();
    const f = () => setV((x) => x + 1);
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return v;
}

export function resolvedPlace(e: MichelinEntry): KakaoPlace | null | undefined {
  return resolved[e.key];
}

/** 미쉐린 식당을 카카오에서 찾아 좌표·주소를 얻어요 (결과는 저장해 둬요) */
export async function resolveEntry(key: string, e: MichelinEntry): Promise<KakaoPlace | null> {
  if (e.key in resolved) return resolved[e.key];
  const want = norm(e.name);
  const pick = (list: KakaoPlace[]) =>
    list.find((p) => {
      const n = norm(p.place_name);
      return (n === want || n.startsWith(want) || (want.length >= 3 && want.startsWith(n) && n.length >= 3)) && CITY_PREFIX[e.city].some((c) => (p.address_name || '').startsWith(c));
    }) ?? null;
  let found: KakaoPlace | null = null;
  for (const q of [`${e.city} ${e.name}`, `${e.city} ${e.name} ${e.cuisine}`]) {
    try {
      const r = await searchPlaces(key, q, '전체', { page: 1, size: 15 });
      found = pick(r.places.filter((p) => p.category_group_code === 'FD6' || p.category_group_code === 'CE7' || !p.category_group_code));
      if (found) break;
    } catch (err) {
      throw err;
    }
  }
  resolved[e.key] = found;
  save();
  index();
  return found;
}
