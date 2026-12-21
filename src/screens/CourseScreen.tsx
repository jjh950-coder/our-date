import { useEffect, useMemo, useRef, useState } from 'react';
import { useKeyboardScroll } from '../keyboard';
import { ActivityIndicator, Keyboard, Modal, Pressable, ScrollView, ScrollViewInstance, Text, TextInput, View } from 'react-native';
import { Area, AreaPicker } from '../AreaPicker';
import { Chip } from '../Chip';
import { makeCourse, Mood, MOODS, REGIONS, Step } from '../data';
import { distanceM, driveMinutes, walkMinutes, KakaoPlace, ENV_KEY, formatDist, KakaoError, openDirections, openKakaoSearch, openPlace, placeCoord, shortCategory } from '../kakao';
import { buildCourse, CourseOpts, CourseStop, findStop } from '../realCourse';
import { DateRecord, useStored } from '../storage';
import { BudgetPlan, planBudget } from '../budget';
import { EMPTY_NAVER, formatCount, hasNaver, NaverKeys, openNaver } from '../naver';
import { KeySettings } from './KeySettings';
import { useWishlist, wishFromPlace } from '../wishlist';
import { C, s } from '../theme';
import { MichelinBadge } from './MichelinView';

const STEP_ICON: Record<Step, string> = { 카페: '☕', 놀거리: '🎡', 식사: '🍽️', 밤: '🌙' };

type SaveFn = (label: string, places: string[], spots?: KakaoPlace[]) => void;

export function CourseScreen({ onSave, onNeedKey, startArea }: { onSave: SaveFn; onNeedKey: () => void; startArea?: Area | null }) {
  const [savedKey, setSavedKey, loaded] = useStored<string>('kakaoKey', '');
  const [naver, setNaver, naverLoaded] = useStored<NaverKeys>('naverKeys', EMPTY_NAVER);
  const [settings, setSettings] = useState(false);
  const key = savedKey || ENV_KEY;
  if (!loaded || !naverLoaded) return <View style={s.screen} />;
  return (
    <>
      {key ? (
        <RealCourse apiKey={key} naver={naver} onSave={onSave} startArea={startArea ?? null} onSettings={() => setSettings(true)} />
      ) : (
        <SampleCourse onSave={onSave} onNeedKey={() => setSettings(true)} />
      )}
      <Modal visible={settings} animationType="slide" onRequestClose={() => setSettings(false)}>
        <KeySettings
          kakao={savedKey}
          naver={naver}
          onCancel={() => setSettings(false)}
          onSave={(k, n) => {
            setSavedKey(k);
            setNaver(n);
            setSettings(false);
          }}
        />
      </Modal>
    </>
  );
}

function MoodChips({ mood, setMood }: { mood: Mood | null; setMood: (m: Mood | null) => void }) {
  return (
    <View style={s.wrap}>
      <Chip label="상관없음" active={mood === null} onPress={() => setMood(null)} />
      {MOODS.map((m) => (
        <Chip key={m} label={m} active={m === mood} onPress={() => setMood(m)} />
      ))}
    </View>
  );
}

// 카카오 장소 검색으로 전국 어디서나 실제 코스 만들기
function RealCourse({ apiKey, naver, onSave, startArea, onSettings }: { apiKey: string; naver: NaverKeys; onSave: SaveFn; startArea: Area | null; onSettings: () => void }) {
  const kb = useKeyboardScroll<ScrollViewInstance>();
  const resultY = useRef(0);
  const [warn, setWarn] = useState('');
  const [records] = useStored<DateRecord[]>('records', []);
  const again = useMemo(() => records.filter((r) => r.again).flatMap((r) => r.spots ?? []), [records]);
  const [budget, setBudget] = useState<number | null>(null);
  const [budgetText, setBudgetText] = useState('');
  const [plan, setPlan] = useState<BudgetPlan | null>(null);
  const opts: CourseOpts = { naver, onWarn: setWarn, again, tiers: plan?.tiers, steps: plan?.steps };
  const [area, setArea] = useState<Area | null>(startArea);
  const wish = useWishlist();
  const [mood, setMood] = useState<Mood | null>(null);
  const [stops, setStops] = useState<CourseStop[]>([]);
  const [loading, setLoading] = useState(false);
  const [swapping, setSwapping] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [courseArea, setCourseArea] = useState<Area | null>(null);

  const errMsg = (e: unknown) => (e instanceof KakaoError ? e.message : '코스를 만드는 중 문제가 생겼어요.');

  const make = async (a: Area | null = area, m: Mood | null = mood) => {
    if (!a) {
      setError('지역을 입력하거나 📍 내 위치를 눌러 주세요.');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError('');
    try {
      setWarn('');
      const p = budget ? planBudget(budget, records, m) : null;
      setPlan(p);
      const c = await buildCourse(apiKey, a, m, { ...opts, tiers: p?.tiers, steps: p?.steps });
      setStops(c);
      setCourseArea(a);
      // 만든 코스가 보이게 아래로 내려가요
      if (c.length) setTimeout(() => kb.ref.current?.scrollTo({ y: Math.max(0, resultY.current - 8), animated: true }), 250);
      if (!c.length) setError(`"${a.label}"에서 장소를 찾지 못했어요. 지역 이름을 바꿔 보세요.`);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startArea) make(startArea);
  }, [startArea]);

  const swap = async (i: number) => {
    if (!courseArea) return;
    setSwapping(i);
    setError('');
    try {
      const prev = i > 0 ? placeCoord(stops[i - 1].place) : courseArea.near;
      const stop = await findStop(apiKey, courseArea, mood, stops[i].step, prev, stops.map((x) => x.place.id), opts);
      if (stop) setStops((list) => list.map((x, j) => (j === i ? stop : x)));
      else setError('근처에 다른 장소가 없어요.');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSwapping(null);
    }
  };

  return (
    <ScrollView ref={kb.ref} onScroll={kb.onScroll} scrollEventThrottle={16} style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>오늘 어디 갈까? 💕</Text>
      <Text style={s.sub}>전국 어디든 지역을 입력하면 걸어서 이동할 수 있는 코스를 짜드려요</Text>
      <Pressable onPress={onSettings} style={[s.card, { marginTop: 10, marginBottom: 0, paddingVertical: 10, backgroundColor: hasNaver(naver) ? C.card : C.primarySoft, borderColor: hasNaver(naver) ? C.line : C.primarySoft }]}>
        <Text style={{ color: hasNaver(naver) ? C.sub : C.primary, fontWeight: hasNaver(naver) ? '500' : '700', fontSize: 13 }}>
          {hasNaver(naver) ? '✓ 네이버 블로그 리뷰가 많은 곳 위주로 골라요 · 키 설정' : '⭐ 네이버 키를 넣으면 리뷰 많은 곳 위주로 골라줘요 ›'}
        </Text>
      </Pressable>

      <Text style={s.h2}>지역</Text>
      <AreaPicker apiKey={apiKey} value={area} onChange={setArea} onSubmit={(a) => make(a)} />

      <Text style={s.h2}>분위기</Text>
      <MoodChips mood={mood} setMood={(m) => { setMood(m); if (stops.length) make(courseArea, m); }} />

      <Text style={s.h2}>예산 (두 사람)</Text>
      <View style={s.wrap}>
        {[null, 30000, 50000, 70000, 100000].map((b) => (
          <Chip key={String(b)} label={b ? `${b / 10000}만 원` : '제한 없음'} active={budget === b && !(b && budgetText)} onPress={() => { setBudget(b); setBudgetText(''); }} />
        ))}
      </View>
      <TextInput
        style={[s.input, { marginTop: 10 }]}
        value={budgetText}
        onChangeText={(v) => {
          const n = parseInt(v.replace(/[^0-9]/g, '') || '0', 10);
          setBudgetText(n ? String(n) : '');
          setBudget(n ? (n < 100 ? n * 10000 : n) : null);
        }}
        keyboardType="number-pad"
        placeholder="직접 입력 (원 단위, 예: 45000)"
      />
      {again.length > 0 && <Text style={[s.sub, { fontSize: 12 }]}>💗 다시 가고 싶은 곳 {again.length}곳과 비슷하거나 가까운 곳을 먼저 골라요</Text>}

      <Pressable style={[s.btn, loading && { opacity: 0.6 }]} disabled={loading} onPress={() => make()}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{stops.length ? '🔄 다른 코스 보기' : '✨ 코스 만들기'}</Text>}
      </Pressable>
      {!!error && <Text style={{ color: C.primary, marginTop: 12, fontWeight: '600' }}>{error}</Text>}
      {!!warn && <Text style={{ color: C.sub, marginTop: 8, fontSize: 12 }}>⚠️ {warn}</Text>}

      {stops.length > 0 && (
        <>
          <Text style={s.h2} onLayout={(e) => (resultY.current = e.nativeEvent.layout.y)}>
            {courseArea?.label} 추천 코스
          </Text>
          {plan && budget && (
            <View style={[s.card, { backgroundColor: plan.over ? '#FFF1E6' : '#EEF8F0', borderColor: plan.over ? '#FFF1E6' : '#EEF8F0' }]}>
              <Text style={{ fontWeight: '800', color: C.text }}>
                예상 비용 약 {wonShort(plan.total)} / 예산 {wonShort(budget)}
              </Text>
              <Text style={[s.sub, { marginTop: 4, lineHeight: 19 }]}>
                {plan.over
                  ? '카페·식사만 남기고 싼 곳으로 골라도 예산보다 조금 넘어요.'
                  : Object.values(plan.tiers).includes('cheap') || plan.steps.length < 4
                    ? `예산에 맞추려고 ${[...(plan.steps.length < 4 ? ['일부 단계를 빼고'] : []), ...(Object.values(plan.tiers).includes('cheap') ? ['가성비 좋은 곳 위주로'] : [])].join(' ')} 골랐어요.`
                    : '예산 안에서 넉넉하게 골랐어요.'}
                {plan.fromHistory.length ? ` (${plan.fromHistory.join('·')} 비용은 정산 기록 평균 기준)` : ' (정산 기록이 쌓이면 더 정확해져요)'}
              </Text>
            </View>
          )}
          {stops.map((st, i) => {
            const d = i > 0 ? distanceM(placeCoord(stops[i - 1].place), placeCoord(st.place)) : null;
            return (
              <View key={st.place.id}>
                {d !== null && (
                  <Text style={{ textAlign: 'center', color: C.sub, fontSize: 12, marginBottom: 8, marginTop: -4 }}>
                    ↓ {formatDist(d)} · 🚶 약 {walkMinutes(d)}분 · 🚗 약 {driveMinutes(d)}분
                  </Text>
                )}
                <View style={[s.card, { opacity: swapping === i ? 0.5 : 1 }]}>
                  <Pressable style={[s.row, { alignItems: 'flex-start' }]} onPress={() => openPlace(st.place)}>
                    <View style={{ width: 44, alignItems: 'center' }}>
                      <Text style={{ fontSize: 26 }}>{STEP_ICON[st.step]}</Text>
                      <Text style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>{st.step}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{st.place.place_name}</Text>
                      <MichelinBadge place={st.place} />
                      <Text style={{ marginTop: 4, fontSize: 12, color: C.primary, fontWeight: '600' }}>
                        {shortCategory(st.place.category_name)}
                        {st.reviews != null ? `  ·  📝 블로그 리뷰 ${formatCount(st.reviews)}건` : ''}
                      </Text>
                      <Text style={[s.sub, { marginTop: 4 }]}>{st.place.road_address_name || st.place.address_name}</Text>
                      {!!st.again && <Text style={{ marginTop: 4, fontSize: 12, color: C.primary }}>{st.again}</Text>}
                      {plan?.est[st.step] != null && <Text style={[s.sub, { marginTop: 4, fontSize: 12 }]}>💸 예상 약 {wonShort(plan.est[st.step])}{st.tier === 'cheap' ? ' (가성비)' : ''}</Text>}
                    </View>
                    <Pressable onPress={() => wish.toggle(wishFromPlace(st.place))} hitSlop={12} style={{ paddingLeft: 8 }}>
                      <Text style={{ fontSize: 24, color: wish.has(st.place.id) ? C.primary : '#D5D5DA' }}>{wish.has(st.place.id) ? '♥' : '♡'}</Text>
                    </Pressable>
                  </Pressable>
                  <Pressable onPress={() => openPlace(st.place)} style={{ marginTop: 8 }}>
                    <Text style={{ color: C.sub, fontSize: 12 }}>🕐 영업시간·쉬는 날 확인하기 ›</Text>
                  </Pressable>
                  <View style={[s.row, { gap: 8, marginTop: 10 }]}>
                    <SmallBtn label="지도" onPress={() => openPlace(st.place)} />
                    <SmallBtn label="네이버" onPress={() => openNaver(st.place)} />
                    <SmallBtn label="길찾기" onPress={() => openDirections(st.place)} />
                    <SmallBtn label={swapping === i ? '찾는 중…' : '다른 곳'} onPress={() => swapping === null && swap(i)} />
                  </View>
                </View>
              </View>
            );
          })}
          <Pressable style={s.btnGhost} onPress={() => onSave(courseArea?.label.replace('📍 ', '') ?? '', stops.map((x) => x.place.place_name), stops.map((x) => x.place))}>
            <Text style={s.btnGhostText}>이 코스로 데이트 기록하기</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: C.primarySoft }}>
      <Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

// 카카오 키가 없을 때 보여주는 서울 예시 코스
function SampleCourse({ onSave, onNeedKey }: { onSave: SaveFn; onNeedKey: () => void }) {
  const [region, setRegion] = useState(REGIONS[0]);
  const [mood, setMood] = useState<Mood | null>(null);
  const [seed, setSeed] = useState(0);
  const course = useMemo(() => makeCourse(region, mood), [region, mood, seed]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={s.h1}>오늘 어디 갈까? 💕</Text>
      <Pressable style={[s.card, { backgroundColor: C.primarySoft, borderColor: C.primarySoft, marginTop: 10 }]} onPress={onNeedKey}>
        <Text style={{ color: C.primary, fontWeight: '700' }}>🔑 카카오 키를 넣으면 전국 어디서든 실제 장소로 코스를 짜드려요 ›</Text>
        <Text style={[s.sub, { marginTop: 4 }]}>지금은 서울 예시 코스예요</Text>
      </Pressable>

      <Text style={s.h2}>지역</Text>
      <View style={s.wrap}>
        {REGIONS.map((r) => (
          <Chip key={r} label={r} active={r === region} onPress={() => setRegion(r)} />
        ))}
      </View>
      <Text style={s.h2}>분위기</Text>
      <MoodChips mood={mood} setMood={setMood} />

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
              {spot.step} · 1인 {spot.price} · 카카오맵에서 찾기 ›
            </Text>
          </View>
        </Pressable>
      ))}

      <Pressable style={s.btn} onPress={() => setSeed((n) => n + 1)}>
        <Text style={s.btnText}>🔄 다른 코스 보기</Text>
      </Pressable>
      <Pressable style={s.btnGhost} onPress={() => onSave(region, course.map((c) => c.name))}>
        <Text style={s.btnGhostText}>이 코스로 데이트 기록하기</Text>
      </Pressable>
    </ScrollView>
  );
}

function wonShort(n: number) {
  return n >= 10000 ? `${(Math.round(n / 1000) / 10).toString()}만 원` : `${Math.round(n / 100) * 100}원`;
}
