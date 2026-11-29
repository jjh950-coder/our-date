import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';
import { Spot } from './src/data';
import { CourseScreen } from './src/screens/CourseScreen';
import { FoodScreen } from './src/screens/FoodScreen';
import { Draft, RecordScreen } from './src/screens/RecordScreen';
import { C } from './src/theme';
import { today } from './src/storage';
import { KakaoPlace } from './src/kakao';

type Tab = 'course' | 'food' | 'record';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'course', label: '코스 추천', icon: '🗺️' },
  { key: 'food', label: '맛집', icon: '🍽️' },
  { key: 'record', label: '기록', icon: '📔' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('course');
  const [draft, setDraft] = useState<Draft | null>(null);

  const saveCourse = (region: string, course: Spot[]) => {
    setDraft({ date: today(), region, title: `${region} 데이트`, places: course.map((c) => c.name).join(' → ') });
    setTab('record');
  };

  const recordPlace = (p: KakaoPlace) => {
    setDraft({ date: today(), title: p.place_name, places: `${p.place_name} (${p.road_address_name || p.address_name})` });
    setTab('record');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      <View style={{ flex: 1, paddingTop: 24 }}>
        {tab === 'course' && <CourseScreen onSave={saveCourse} />}
        {tab === 'food' && <FoodScreen onRecord={recordPlace} />}
        {tab === 'record' && <RecordScreen draft={draft} clearDraft={() => setDraft(null)} />}
      </View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#fff', paddingBottom: 6 }}>
        {TABS.map((t) => (
          <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ fontSize: 22, opacity: tab === t.key ? 1 : 0.45 }}>{t.icon}</Text>
            <Text style={{ fontSize: 12, marginTop: 2, color: tab === t.key ? C.primary : C.sub, fontWeight: tab === t.key ? '700' : '500' }}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
