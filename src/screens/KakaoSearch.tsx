import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Chip } from '../Chip';
import { Area, AreaPicker } from '../AreaPicker';
import { CATEGORY, CategoryName, ENV_KEY, KakaoError, KakaoPlace, openDirections, openPlace, searchPlaces, shortCategory } from '../kakao';
import { useStored } from '../storage';
import { C, s } from '../theme';

export function KakaoSearch({ onRecord }: { onRecord: (p: KakaoPlace) => void }) {
  const [savedKey, setSavedKey] = useStored<string>('kakaoKey', '');
  const key = savedKey || ENV_KEY;
  const [keyEdit, setKeyEdit] = useState(false);
  const [area, setArea] = useState<Area | null>(null);
  const [category, setCategory] = useState<CategoryName>('음식점');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<KakaoPlace[]>([]);
  const [page, setPage] = useState(1);
  const [isEnd, setIsEnd] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [favs, setFavs] = useStored<KakaoPlace[]>('kakaoFavs', []);
  const [onlyFav, setOnlyFav] = useState(false);

  const run = async (nextPage = 1, a: Area | null = area) => {
    const DEFAULT_KW: Record<CategoryName, string> = { 전체: '맛집', 음식점: '맛집', 카페: '카페', 관광명소: '가볼만한곳', 문화시설: '전시' };
    const kw = q.trim() || DEFAULT_KW[category];
    const query = a?.near ? kw : `${a?.query ?? ''} ${kw}`.trim();
    if (!a && !q.trim()) {
      setError('지역을 입력하거나 검색어를 넣어 주세요.');
      return;
    }
    setLoading(true);
    setError('');
    setOnlyFav(false);
    try {
      const r = await searchPlaces(key, query, category, { page: nextPage, near: a?.near, radius: 3000, sort: a?.near ? 'distance' : 'accuracy' });
      setResults((prev) => (nextPage === 1 ? r.places : [...prev, ...r.places]));
      setPage(nextPage);
      setIsEnd(r.isEnd);
      setSearched(true);
    } catch (e) {
      setError(e instanceof KakaoError ? e.message : '검색 중 문제가 생겼어요.');
    } finally {
      setLoading(false);
    }
  };

  const isFav = (p: KakaoPlace) => favs.some((f) => f.id === p.id);
  const toggleFav = (p: KakaoPlace) => setFavs((list) => (list.some((f) => f.id === p.id) ? list.filter((f) => f.id !== p.id) : [p, ...list]));

  if (!key || keyEdit) {
    return <KeySetup initial={savedKey} onSave={(k) => { setSavedKey(k); setKeyEdit(false); }} onCancel={key ? () => setKeyEdit(false) : undefined} />;
  }

  const data = onlyFav ? favs : results;

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={s.pad}
      data={data}
      keyExtractor={(p) => p.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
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
            <Chip label={`♥ 찜 ${favs.length}`} active={onlyFav} onPress={() => setOnlyFav((v) => !v)} />
          </View>
          {!!error && <Text style={{ color: C.primary, marginTop: 12, fontWeight: '600' }}>{error}</Text>}
          <View style={{ height: 16 }} />
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : (
          <Text style={[s.sub, { textAlign: 'center', marginTop: 20 }]}>
            {onlyFav ? '아직 찜한 곳이 없어요' : searched ? '검색 결과가 없어요' : '지역을 고르거나 📍 내 위치를 눌러 보세요'}
          </Text>
        )
      }
      ListFooterComponent={
        loading ? (
          <ActivityIndicator color={C.primary} style={{ marginTop: 16 }} />
        ) : !onlyFav && !isEnd && results.length > 0 ? (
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
              <Text style={{ marginTop: 4, fontSize: 12, color: C.primary, fontWeight: '600' }}>{shortCategory(item.category_name)}</Text>
              <Text style={[s.sub, { marginTop: 4 }]}>{item.road_address_name || item.address_name}</Text>
              {!!item.phone && <Text style={[s.sub, { marginTop: 2 }]}>{item.phone}</Text>}
            </Pressable>
            <Pressable onPress={() => toggleFav(item)} hitSlop={12} style={{ padding: 8 }}>
              <Text style={{ fontSize: 26, color: isFav(item) ? C.primary : '#D5D5DA' }}>{isFav(item) ? '♥' : '♡'}</Text>
            </Pressable>
          </View>
          <View style={[s.row, { gap: 8, marginTop: 10 }]}>
            <SmallBtn label="지도 보기" onPress={() => openPlace(item)} />
            <SmallBtn label="길찾기" onPress={() => openDirections(item)} />
            <SmallBtn label="기록하기" onPress={() => onRecord(item)} />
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
