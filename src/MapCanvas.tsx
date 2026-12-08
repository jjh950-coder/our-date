import { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { MapPoint, mapHtml } from './mapHtml';

// 카카오 지도 (JavaScript 키 필요). 핀을 누르면 onOpen(기록 id)
export function MapCanvas({ jsKey, points, onOpen, onError, height }: { jsKey: string; points: MapPoint[]; onOpen: (id: string) => void; onError: (msg: string) => void; height: number }) {
  const html = useMemo(() => mapHtml(jsKey, points), [jsKey, points]);
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#eee' }}>
      <WebView
        originWhitelist={['*']}
        // 카카오 개발자 사이트에 'http://localhost' 를 웹 도메인으로 등록해야 지도가 열려요
        source={{ html, baseUrl: 'http://localhost' }}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        onMessage={(e) => {
          const msg = e.nativeEvent.data;
          if (msg.startsWith('open:')) onOpen(msg.slice(5));
          else if (msg.startsWith('error:')) onError(msg.slice(6));
        }}
        style={{ flex: 1 }}
      />
    </View>
  );
}
