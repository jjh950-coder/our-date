import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

// 다른 앱(인스타, 네이버지도, 카카오맵 등)에서 '공유 → 우리 데이트'로 보낸 글자/링크 받기
export function useSharedText() {
  const [text, setText] = useState<string | null>(null);

  const check = useCallback(() => {
    if (Platform.OS === 'web') {
      // 웹 미리보기 테스트용: ?share=...
      const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('share') : null;
      if (q) setText(q);
      return;
    }
    try {
      const payloads = Sharing.getSharedPayloads();
      const value = payloads
        .filter((p) => p.shareType === 'text' || p.shareType === 'url')
        .map((p) => p.value)
        .filter(Boolean)
        .join('\n');
      if (value) setText(value);
    } catch {}
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [check]);

  const consume = useCallback(() => {
    setText(null);
    if (Platform.OS === 'web') {
      if (typeof history !== 'undefined') history.replaceState(null, '', location.pathname);
      return;
    }
    try {
      Sharing.clearSharedPayloads();
    } catch {}
  }, []);

  return { text, consume };
}
