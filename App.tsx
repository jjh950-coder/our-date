import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';
import { CourseScreen } from './src/screens/CourseScreen';
import { FoodScreen } from './src/screens/FoodScreen';
import { Draft, RecordScreen } from './src/screens/RecordScreen';
import { C } from './src/theme';
import { Pin, today } from './src/storage';
import { KakaoPlace, pinFromPlace } from './src/kakao';
import { Area } from './src/AreaPicker';
import { WishScreen } from './src/screens/WishScreen';
import { WishItem } from './src/wishlist';
import { useSharedText } from './src/incomingShare';
import { KeyboardSafe, useKeyboardVisible } from './src/keyboard';

type Tab = 'course' | 'food' | 'wish' | 'record';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'course', label: '코스 추천', icon: '🗺️' },
  { key: 'food', label: '맛집', icon: '🍽️' },
  { key: 'wish', label: '가고 싶은 곳', icon: '💝' },
  { key: 'record', label: '기록', icon: '📔' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('course');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [startArea, setStartArea] = useState<Area | null>(null);
  const shared = useSharedText();
  const keyboardOpen = useKeyboardVisible();

  // 인스타 등에서 공유받으면 '가고 싶은 곳'으로 이동해 저장 화면 열기
  useEffect(() => {
    if (shared.text) setTab('wish');
  }, [shared.text]);

  const saveCourse = (label: string, places: string[], pins?: Pin[]) => {
    setDraft({ date: today(), region: label, title: `${label} 데이트`, places: places.join(' → '), pins });
    setTab('record');
  };

  const recordPlace = (p: KakaoPlace) => {
    setDraft({ date: today(), title: p.place_name, places: `${p.place_name} (${p.road_address_name || p.address_name})`, pins: [pinFromPlace(p)] });
    setTab('record');
  };

  const recordWish = (w: WishItem) => {
    setDraft({ date: today(), title: w.name, places: w.address ? `${w.name} (${w.address})` : w.name, memo: w.memo, pins: w.place ? [pinFromPlace(w.place)] : undefined });
    setTab('record');
  };

  const courseFrom = (a: Area) => {
    setStartArea(a);
    setTab('course');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      <KeyboardSafe>
        <View style={{ flex: 1, paddingTop: 24 }}>
          {tab === 'course' && <CourseScreen onSave={saveCourse} onNeedKey={() => setTab('food')} startArea={startArea} />}
          {tab === 'food' && <FoodScreen onRecord={recordPlace} />}
          {tab === 'wish' && (
            <WishScreen onFind={() => setTab('food')} onCourse={courseFrom} onVisited={recordWish} sharedText={shared.text} onSharedDone={shared.consume} />
          )}
          {tab === 'record' && <RecordScreen draft={draft} clearDraft={() => setDraft(null)} />}
        </View>
        {!keyboardOpen && (
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#fff', paddingBottom: 6 }}>
            {TABS.map((t) => (
              <Pressable
                key={t.key}
                onPress={() => {
                  setStartArea(null);
                  setTab(t.key);
                }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}
              >
                <Text style={{ fontSize: 22, opacity: tab === t.key ? 1 : 0.45 }}>{t.icon}</Text>
                <Text style={{ fontSize: 12, marginTop: 2, color: tab === t.key ? C.primary : C.sub, fontWeight: tab === t.key ? '700' : '500' }}>
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </KeyboardSafe>
    </SafeAreaView>
  );
}
