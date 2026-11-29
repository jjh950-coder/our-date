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
};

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
