import { useEffect, useRef, useState } from 'react';
import { useKeyboardScroll } from '../keyboard';
import { ActivityIndicator, FlatList, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { Chip } from '../Chip';
import { Area, AreaPicker } from '../AreaPicker';
import { CATEGORY, CategoryName, ENV_KEY, KakaoError, KakaoPlace, openDirections, openPlace, regionName, searchPlaces, shortCategory } from '../kakao';
import { getMyCoord } from '../location';
import { useStored } from '../storage';
import { EMPTY_NAVER, formatCount, hasNaver, NaverError, NaverKeys, openNaver, reviewCounts } from '../naver';
import { KeySettings } from './KeySettings';
import { useWishlist, wishFromPlace } from '../wishlist';
import { C, s } from '../theme';
import { MichelinBadge } from './MichelinView';

/** 다른 화면(음식 월드컵 등)에서 검색어를 넘겨 바로 찾을 때 */
export type SearchPreset = { q: string; nearMe: boolean; n: number; cat?: CategoryName; area?: string };

export function KakaoSearch({ onRecord, preset }: { onRecord: (p: KakaoPlace) => void; preset?: SearchPreset | null }) {
  const [savedKey, setSavedKey, keyLoaded] = useStored<string>('kakaoKey', '');
  const kb = useKeyboardScroll<FlatList<KakaoPlace>>();
  const headerH = useRef(0);
  const key = savedKey || ENV_KEY;
  const [keyEdit, setKeyEdit] = useState(false);
  const [area, setArea] = useState<Area | null>(preset?.area ? { label: preset.area, query: preset.area } : null);
  const [category, setCategory] = useState<CategoryName>('음식점');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<KakaoPlace[]>([]);
  const [page, setPage] = useState(1);
  const batchOf = useRef<Record<string, number>>({}); // 장소 id → 몇 번째 더보기에서 나왔는지
  const [isEnd, setIsEnd] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const wish = useWishlist();
  const [naver, setNaver] = useStored<NaverKeys>('naverKeys', EMPTY_NAVER);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [sortMode, setSortMode] = useState<'review' | 'accuracy'>('review');
  const [naverWarn, setNaverWarn] = useState('');

  const run = async (nextPage = 1, a: Area | null = area, qText: string = q, cat: CategoryName = category) => {
    const DEFAULT_KW: Record<CategoryName, string> = { 전체: '맛집', 음식점: '맛집', 카페: '카페', 관광명소: '가볼만한곳', 문화시설: '전시', 숙소: '숙소' };
    const kw = qText.trim() || DEFAULT_KW[cat];
    const query = a?.near ? kw : `${a?.query ?? ''} ${kw}`.trim();
    if (!a && !qText.trim()) {
      setError('지역을 입력하거나 검색어를 넣어 주세요.');
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setError('');
    try {
      const r = await searchPlaces(key, query, cat, { page: nextPage, near: a?.near, radius: 3000, sort: a?.near ? 'distance' : 'accuracy' });
      // 더보기: 위에 있던 목록은 그대로 두고, 처음 보는 곳만 아래에 붙여요
      if (nextPage === 1) batchOf.current = {};
      const fresh = r.places.filter((p) => !(p.id in batchOf.current));
      fresh.forEach((p) => (batchOf.current[p.id] = nextPage));
      setResults((prev) => (nextPage === 1 ? fresh : [...prev, ...fresh]));
      // 검색 결과가 보이게 아래로 내려가요
      if (nextPage === 1 && r.places.length) setTimeout(() => kb.ref.current?.scrollToOffset({ offset: Math.max(0, headerH.current - 8), animated: true }), 250);
      if (hasNaver(naver)) {
        setNaverWarn('');
        reviewCounts(naver, r.places)
          .then((c) => setCounts((prev) => ({ ...prev, ...c })))
          .catch((e) => setNaverWarn(e instanceof NaverError ? e.message : '리뷰 수를 가져오지 못했어요.'));
      }
      setPage(nextPage);
      setIsEnd(r.isEnd);
      setSearched(true);
    } catch (e) {
      setError(e instanceof KakaoError ? e.message : '검색 중 문제가 생겼어요.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!preset || !keyLoaded) return;
    const cat: CategoryName = preset.cat ?? '음식점';
    setQ(preset.q);
    setCategory(cat);
    setError('');
    if (preset.area) {
      const a = { label: preset.area, query: preset.area };
      setArea(a);
      if (key) run(1, a, preset.q, cat);
      return;
    }
    if (!preset.nearMe || !key) {
      setResults([]);
      setSearched(false);
      if (area) run(1, area, preset.q, cat);
      else setError(`어디서 ${preset.q} 찾을까요? 위에서 지역을 골라 주세요 👆`);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const near = await getMyCoord();
        let label = '내 주변';
        try {
          const n = await regionName(key, near);
          if (n) label = n;
        } catch {}
        const a = { label: `📍 ${label}`, query: '', near };
        setArea(a);
        await run(1, a, preset.q, cat);
      } catch (e) {
        setError(e instanceof Error ? e.message : '위치를 가져오지 못했어요.');
        setLoading(false);
      }
    })();
  }, [preset?.n, keyLoaded]);

  const isFav = (p: KakaoPlace) => wish.has(p.id);
  const toggleFav = (p: KakaoPlace) => wish.toggle(wishFromPlace(p));

  if (key && keyEdit) {
    return (
      <KeySettings
        kakao={savedKey}
        naver={naver}
        onCancel={() => setKeyEdit(false)}
        onSave={(k, n) => {
          if (k) setSavedKey(k);
          setNaver(n);
          setKeyEdit(false);
        }}
      />
    );
  }
  if (!key) {
    return <KeySetup initial={savedKey} onSave={(k) => { setSavedKey(k); setKeyEdit(false); }} onCancel={key ? () => setKeyEdit(false) : undefined} />;
  }

  const byReview = hasNaver(naver) && sortMode === 'review';
  // 리뷰순은 같은 '더보기' 묶음 안에서만 정렬해서, 이미 본 목록 순서가 바뀌지 않게
  const data = byReview
    ? [...results].sort((a, b) => (batchOf.current[a.id] ?? 0) - (batchOf.current[b.id] ?? 0) || (counts[b.id] ?? -1) - (counts[a.id] ?? -1))
    : results;

  return (
    <FlatList
      ref={kb.ref}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      style={s.screen}
      contentContainerStyle={s.pad}
      data={data}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={
        <View onLayout={(e) => (headerH.current = e.nativeEvent.layout.height)}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={s.h1}>카카오맵 검색 🔎</Text>
            <Pressable onPress={() => setKeyEdit(true)} hitSlop={10}>
              <Text style={{ color: C.sub, fontSize: 12 }}>키 설정</Text>
            </Pressable>
          </View>
          <Text style={s.sub}>실제 장소를 찾아보고 카카오맵으로 바로 열 수 있어요</Text>

          <View style={[s.row, { marginTop: 14, gap: 8 }]}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0 }]}
              value={q}
              onChangeText={setQ}
              placeholder="예: 파스타, 분위기 좋은 카페"
              returnKeyType="search"
              onSubmitEditing={() => run(1)}
            />
            <Pressable onPress={() => run(1)} style={{ backgroundColor: C.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center', alignSelf: 'stretch' }}>
              <Text style={s.btnText}>검색</Text>
            </Pressable>
          </View>

          <Text style={s.h2}>지역</Text>
          <AreaPicker apiKey={key} value={area} onChange={setArea} onSubmit={(a) => run(1, a)} />
          <Text style={s.h2}>종류</Text>
          <View style={s.wrap}>
            {(Object.keys(CATEGORY) as CategoryName[]).map((c) => (
              <Chip key={c} label={c} active={c === category} onPress={() => setCategory(c)} />
            ))}
          </View>
          {!!error && <Text style={{ color: C.primary, marginTop: 12, fontWeight: '600' }}>{error}</Text>}
          {hasNaver(naver) ? (
            <View style={[s.wrap, { marginTop: 14 }]}>
              <Chip label="📝 리뷰 많은 순" active={sortMode === 'review'} onPress={() => setSortMode('review')} />
              <Chip label="검색 정확도 순" active={sortMode === 'accuracy'} onPress={() => setSortMode('accuracy')} />
            </View>
          ) : (
            <Pressable onPress={() => setKeyEdit(true)} style={{ marginTop: 12 }}>
              <Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>⭐ 네이버 키를 넣으면 블로그 리뷰 많은 순으로 볼 수 있어요 ›</Text>
            </Pressable>
          )}
          {!!naverWarn && <Text style={{ color: C.sub, marginTop: 8, fontSize: 12 }}>⚠️ {naverWarn}</Text>}
          <View style={{ height: 16 }} />
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : (
          <Text style={[s.sub, { textAlign: 'center', marginTop: 20 }]}>
            {searched ? '검색 결과가 없어요' : '지역을 고르거나 📍 내 위치를 눌러 보세요'}
          </Text>
        )
      }
      ListFooterComponent={
        loading ? (
          <ActivityIndicator color={C.primary} style={{ marginTop: 16 }} />
        ) : !isEnd && results.length > 0 ? (
          <Pressable style={s.btnGhost} onPress={() => run(page + 1)}>
            <Text style={s.btnGhostText}>더 보기</Text>
          </Pressable>
        ) : undefined
      }
      renderItem={({ item }) => (
        <View style={s.card}>
          <View style={s.row}>
            <Pressable style={{ flex: 1 }} onPress={() => openPlace(item)}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{item.place_name}</Text>
              <MichelinBadge place={item} />
              <Text style={{ marginTop: 4, fontSize: 12, color: C.primary, fontWeight: '600' }}>
                {shortCategory(item.category_name)}
                {counts[item.id] != null ? `  ·  📝 블로그 리뷰 ${formatCount(counts[item.id])}건` : ''}
              </Text>
              <Text style={[s.sub, { marginTop: 4 }]}>{item.road_address_name || item.address_name}</Text>
              {!!item.phone && <Text style={[s.sub, { marginTop: 2 }]}>{item.phone}</Text>}
            </Pressable>
            <Pressable onPress={() => toggleFav(item)} hitSlop={12} style={{ padding: 8 }}>
              <Text style={{ fontSize: 26, color: isFav(item) ? C.primary : '#D5D5DA' }}>{isFav(item) ? '♥' : '♡'}</Text>
            </Pressable>
          </View>
          <View style={[s.row, { gap: 8, marginTop: 10 }]}>
            <SmallBtn label="지도" onPress={() => openPlace(item)} />
            <SmallBtn label="네이버" onPress={() => openNaver(item)} />
            <SmallBtn label="길찾기" onPress={() => openDirections(item)} />
            <SmallBtn label="기록" onPress={() => onRecord(item)} />
          </View>
        </View>
      )}
    />
  );
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: C.primarySoft }}>
      <Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

function KeySetup({ initial, onSave, onCancel }: { initial: string; onSave: (k: string) => void; onCancel?: () => void }) {
  const [v, setV] = useState(initial);
  return (
    <View style={[s.screen, s.pad]}>
      <Text style={s.h1}>카카오맵 연결 🔑</Text>
      <Text style={[s.sub, { lineHeight: 20, marginTop: 6 }]}>
        실제 장소 검색에는 카카오 REST API 키가 필요해요.{'\n'}
        developers.kakao.com → 내 애플리케이션 → 앱 키에서 복사해 붙여넣어 주세요.{'\n'}
        키는 이 폰 안에만 저장돼요.
      </Text>
      <TextInput
        style={[s.input, { marginTop: 18 }]}
        value={v}
        onChangeText={setV}
        placeholder="REST API 키"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable style={[s.btn, !v.trim() && { opacity: 0.4 }]} disabled={!v.trim()} onPress={() => onSave(v.trim())}>
        <Text style={s.btnText}>저장하고 검색하기</Text>
      </Pressable>
      {onCancel && (
        <Pressable style={s.btnGhost} onPress={onCancel}>
          <Text style={s.btnGhostText}>취소</Text>
        </Pressable>
      )}
    </View>
  );
}
