import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { KakaoPlace } from '../kakao';
import { C, s } from '../theme';
import { FoodWorldCup } from './FoodWorldCup';
import { KakaoSearch, SearchPreset } from './KakaoSearch';

/** 🏆 월드컵 탭: 음식/데이트 월드컵 → 우승하면 같은 탭 안에서 장소 검색 */
export function WorldCupScreen({ onRecord }: { onRecord: (p: KakaoPlace) => void }) {
  const [preset, setPreset] = useState<(SearchPreset & { name: string }) | null>(null);
  // 검색에서 돌아와도 월드컵 결과가 남도록 화면을 숨기기만 해요
  return (
    <View style={s.screen}>
      <View style={{ flex: 1, display: preset ? 'none' : 'flex' }}>
        <FoodWorldCup
          onSearch={(m, nearMe, kind) => setPreset({ q: m.q, name: m.name, nearMe, n: Date.now(), cat: kind === 'play' ? '전체' : '음식점' })}
        />
      </View>
      {preset && (
        <View style={{ flex: 1 }}>
          <Pressable onPress={() => setPreset(null)} style={{ paddingHorizontal: 20, paddingVertical: 8 }} hitSlop={8}>
            <Text style={{ color: C.primary, fontWeight: '700' }}>← 월드컵 결과로 돌아가기</Text>
          </Pressable>
          <KakaoSearch onRecord={onRecord} preset={preset} />
        </View>
      )}
    </View>
  );
}
