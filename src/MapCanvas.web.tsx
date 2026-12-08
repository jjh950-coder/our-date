import { useMemo } from 'react';
import { View } from 'react-native';
import { MapPoint, mapHtml } from './mapHtml';

// 웹 미리보기용: iframe 으로 같은 지도 HTML을 보여줌
export function MapCanvas({ jsKey, points, onOpen, onError, height }: { jsKey: string; points: MapPoint[]; onOpen: (id: string) => void; onError: (msg: string) => void; height: number }) {
  const html = useMemo(() => mapHtml(jsKey, points), [jsKey, points]);
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#eee' }}>
      {/* @ts-ignore: web only element */}
      <iframe
        srcDoc={html}
        style={{ border: 0, width: '100%', height: '100%' }}
        ref={(el: any) => {
          if (!el || el.__bound) return;
          el.__bound = true;
          window.addEventListener('message', (e: MessageEvent) => {
            if (e.source !== el.contentWindow || typeof e.data !== 'string') return;
            if (e.data.startsWith('open:')) onOpen(e.data.slice(5));
            else if (e.data.startsWith('error:')) onError(e.data.slice(6));
          });
        }}
      />
    </View>
  );
}
