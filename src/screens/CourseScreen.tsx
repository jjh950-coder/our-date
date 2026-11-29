import { useMemo, useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { Chip } from '../Chip';
import { makeCourse, Mood, MOODS, REGIONS, Spot, Step } from '../data';
import { C, s } from '../theme';
import { openKakaoSearch } from '../kakao';

const STEP_ICON: Record<Step, string> = { 카페: '☕', 놀거리: '🎡', 식사: '🍽️', 밤: '🌙' };

export function CourseScreen({ onSave }: { onSave: (region: string, course: Spot[]) => void }) {
  const [region, setRegion] = useState(REGIONS[0]);
  const [mood, setMood] = useState<Mood | null>(null);
  const [seed, setSeed] = useState(0);
  const course = useMemo(() => makeCourse(region, mood), [region, mood, seed]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>오늘 어디 갈까? 💕</Text>
      <Text style={s.sub}>지역과 분위기를 고르면 코스를 짜드려요</Text>

      <Text style={s.h2}>지역</Text>
      <View style={s.wrap}>
        {REGIONS.map((r) => (
          <Chip key={r} label={r} active={r === region} onPress={() => setRegion(r)} />
        ))}
      </View>

      <Text style={s.h2}>분위기</Text>
      <View style={s.wrap}>
        <Chip label="상관없음" active={mood === null} onPress={() => setMood(null)} />
        {MOODS.map((m) => (
          <Chip key={m} label={m} active={m === mood} onPress={() => setMood(m)} />
        ))}
      </View>

      <Text style={s.h2}>추천 코스</Text>
      {course.map((spot, i) => (
        <Pressable key={spot.name} onPress={() => openKakaoSearch(`${region.split('·')[0]} ${spot.name}`)} style={[s.card, s.row, { alignItems: 'flex-start' }]}>
          <View style={{ width: 44, alignItems: 'center' }}>
            <Text style={{ fontSize: 26 }}>{STEP_ICON[spot.step]}</Text>
            <Text style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>{i + 1}단계</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{spot.name}</Text>
            <Text style={[s.sub, { marginTop: 4 }]}>{spot.desc}</Text>
            <Text style={{ marginTop: 6, fontSize: 12, color: C.primary, fontWeight: '600' }}>
              {spot.step} · 1인 {spot.price}  ·  카카오맵에서 찾기 ›
            </Text>
          </View>
        </Pressable>
      ))}

      <Pressable style={s.btn} onPress={() => setSeed((n) => n + 1)}>
        <Text style={s.btnText}>🔄 다른 코스 보기</Text>
      </Pressable>
      <Pressable style={s.btnGhost} onPress={() => onSave(region, course)}>
        <Text style={s.btnGhostText}>이 코스로 데이트 기록하기</Text>
      </Pressable>
      <Text style={[s.sub, { marginTop: 16, textAlign: 'center', fontSize: 11 }]}>
        코스는 예시 데이터예요. 장소를 누르면 카카오맵에서 비슷한 곳을 찾아줘요
      </Text>
    </ScrollView>
  );
}
