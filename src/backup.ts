import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { DateRecord } from './storage';

/** 백업에 담는 데이터 (API 키는 빼요) */
export const BACKUP_KEYS = ['records', 'wishlist', 'anniv', 'names', 'settledMonths'] as const;

type Photo = { mime: string; b64: string };
export type Backup = {
  app: 'our-date';
  version: 1;
  exportedAt: string;
  data: Partial<Record<(typeof BACKUP_KEYS)[number], unknown>>;
  /** 사진 원래 주소 → 사진 데이터 */
  photos: Record<string, Photo>;
};

export type BackupSummary = { records: number; wishlist: number; photos: number; exportedAt: string };

const isWeb = Platform.OS === 'web';

function mimeOf(uri: string) {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic') return 'image/heic';
  return 'image/jpeg';
}

function photoDir() {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ idempotent: true, intermediates: true });
  return dir;
}

/** 갤러리에서 고른 사진은 임시 폴더에 있어서 지워질 수 있어요. 앱 폴더로 복사해 둬요. */
export async function keepPhoto(uri: string): Promise<string> {
  if (isWeb || !uri.startsWith('file:')) return uri;
  try {
    if (uri.startsWith(Paths.document.uri)) return uri;
    const ext = uri.split('?')[0].split('.').pop() || 'jpg';
    const dest = new File(photoDir(), `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
    new File(uri).copySync(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

export async function makeBackup(withPhotos: boolean): Promise<Backup> {
  const data: Backup['data'] = {};
  for (const k of BACKUP_KEYS) {
    const raw = await AsyncStorage.getItem(k);
    if (raw != null) {
      try {
        data[k] = JSON.parse(raw);
      } catch {}
    }
  }
  const photos: Record<string, Photo> = {};
  if (withPhotos && !isWeb) {
    const records = (data.records as DateRecord[] | undefined) ?? [];
    for (const r of records) {
      for (const uri of r.photos ?? []) {
        if (photos[uri] || !uri.startsWith('file:')) continue;
        try {
          const f = new File(uri);
          if (f.exists) photos[uri] = { mime: mimeOf(uri), b64: await f.base64() };
        } catch {}
      }
    }
  }
  return { app: 'our-date', version: 1, exportedAt: new Date().toISOString(), data, photos };
}

function fileName() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `우리데이트-백업-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
}

/** 백업 파일을 만들고 공유창(카톡·드라이브·내 파일 저장 등)을 띄워요 */
export async function exportBackup(withPhotos: boolean): Promise<BackupSummary> {
  const b = await makeBackup(withPhotos);
  const json = JSON.stringify(b);
  if (isWeb) {
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } else {
    const f = new File(Paths.cache, fileName());
    if (f.exists) f.delete();
    f.create();
    f.write(json);
    await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: '백업 파일 저장하기' });
  }
  return summarize(b);
}

export function summarize(b: Backup): BackupSummary {
  const arr = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  return { records: arr(b.data.records), wishlist: arr(b.data.wishlist), photos: Object.keys(b.photos ?? {}).length, exportedAt: b.exportedAt };
}

export function parseBackup(text: string): Backup {
  let b: any;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error('백업 파일을 읽을 수 없어요. 우리 데이트에서 만든 .json 파일인지 확인해 주세요.');
  }
  if (!b || b.app !== 'our-date' || typeof b.data !== 'object') throw new Error('우리 데이트 백업 파일이 아니에요.');
  b.photos = b.photos && typeof b.photos === 'object' ? b.photos : {};
  return b as Backup;
}

/** 파일 고르기 → 내용 읽기. 취소하면 null */
export async function pickBackup(): Promise<Backup | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  let text: string;
  if (isWeb) {
    text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  } else {
    text = await new File(asset.uri).text();
  }
  return parseBackup(text);
}

function byId<T extends { id: string }>(mine: T[], theirs: T[]): T[] {
  const have = new Set(mine.map((x) => x.id));
  return [...mine, ...theirs.filter((x) => x && x.id && !have.has(x.id))];
}

/**
 * 백업을 적용해요.
 * merge: 지금 데이터는 그대로 두고, 없는 기록·찜만 추가
 * replace: 백업 내용으로 전부 바꾸기
 */
export async function restoreBackup(b: Backup, mode: 'merge' | 'replace') {
  // 사진을 앱 폴더에 다시 저장하고 주소를 바꿔요
  const moved: Record<string, string> = {};
  if (!isWeb) {
    for (const [uri, p] of Object.entries(b.photos)) {
      try {
        const ext = p.mime.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        const f = new File(photoDir(), `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
        f.create();
        f.write(p.b64, { encoding: 'base64' });
        moved[uri] = f.uri;
      } catch {}
    }
  }
  const records = ((b.data.records as DateRecord[] | undefined) ?? []).map((r) => ({
    ...r,
    photos: (r.photos ?? []).map((u) => moved[u] ?? u),
  }));

  const get = async <T,>(k: string, fallback: T): Promise<T> => {
    const raw = await AsyncStorage.getItem(k);
    try {
      return raw != null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const put = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v));

  if (mode === 'replace') {
    await put('records', records);
    if (b.data.wishlist !== undefined) await put('wishlist', b.data.wishlist);
    if (b.data.anniv !== undefined) await put('anniv', b.data.anniv);
    if (b.data.names !== undefined) await put('names', b.data.names);
    if (b.data.settledMonths !== undefined) await put('settledMonths', b.data.settledMonths);
  } else {
    await put('records', byId(await get<DateRecord[]>('records', []), records));
    if (Array.isArray(b.data.wishlist)) await put('wishlist', byId(await get<any[]>('wishlist', []), b.data.wishlist as any[]));
    const anniv = await get<string>('anniv', '');
    if (!anniv && b.data.anniv) await put('anniv', b.data.anniv);
    if (b.data.names && !(await AsyncStorage.getItem('names'))) await put('names', b.data.names);
    if (Array.isArray(b.data.settledMonths)) {
      const s = await get<string[]>('settledMonths', []);
      await put('settledMonths', Array.from(new Set([...s, ...(b.data.settledMonths as string[])])));
    }
  }
  return {
    records: await get<DateRecord[]>('records', []),
    anniv: await get<string>('anniv', ''),
  };
}
