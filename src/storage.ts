import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export type DateRecord = {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  region: string;
  places: string;
  rating: number;
  memo: string;
  photos: string[];
  pins?: Pin[]; // 지도에 표시할 장소 위치
  pinsChecked?: boolean; // 다녀온 곳 글자로 위치 찾기를 이미 해봤는지
  pinsAuto?: boolean; // 위치를 글자로 자동으로 찾은 경우
  costs?: CostItem[]; // 데이트 비용
};

export type Pin = { name: string; x: number; y: number; address?: string };

export type Payer = 'me' | 'partner' | 'together';
export type CostItem = { id: string; label: string; category: string; amount: number; payer: Payer };
export const COST_CATEGORIES = ['식사', '카페', '놀거리', '교통', '숙소', '선물', '기타'];

export function costTotal(r: DateRecord) {
  return (r.costs ?? []).reduce((a, c) => a + (c.amount || 0), 0);
}

export function won(n: number) {
  const v = Math.round(n);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${v < 0 ? '-' : ''}${s}원`;
}

export type Names = { me: string; partner: string };
export const DEFAULT_NAMES: Names = { me: '나', partner: '여자친구' };

// 폰 안(웹에선 브라우저)에만 저장되는 간단한 상태 훅
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (raw != null) setValue(JSON.parse(raw));
      })
      .finally(() => setLoaded(true));
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        AsyncStorage.setItem(key, JSON.stringify(v)).catch(() => {});
        return v;
      });
    },
    [key],
  );

  return [value, update, loaded] as const;
}

export function today() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysSince(ymd: string): number | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(ymd.trim());
  if (!m) return null;
  const start = new Date(+m[1], +m[2] - 1, +m[3]);
  if (isNaN(start.getTime())) return null;
  const now = new Date();
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((t.getTime() - start.getTime()) / 86400000) + 1; // 사귄 날 = D+1
}
