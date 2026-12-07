import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { KeyboardSafe, useFormScroll } from '../keyboard';
import { ENV_KEY, KakaoError, KakaoPlace, searchPlaces, shortCategory } from '../kakao';
import { useStored } from '../storage';
import { C, s } from '../theme';
import { linkSource, parseShared, WishItem, wishFromPlace } from '../wishlist';

export function AddWishModal({ sharedText, onSave, onCancel }: { sharedText: string; onSave: (w: WishItem) => void; onCancel: () => void }) {
  const init = parseShared(sharedText);
  const [link, setLink] = useState(init.link);
  const [name, setName] = useState(init.name);
  const [memo, setMemo] = useState('');
  const [place, setPlace] = useState<KakaoPlace | null>(null);
  const [results, setResults] = useState<KakaoPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [savedKey] = useStored<string>('kakaoKey', '');
  const key = savedKey || ENV_KEY;
  const form = useFormScroll();

  const find = async () => {
    if (!name.trim()) {
      setErr('장소 이름을 먼저 적어 주세요.');
      return;
    }
    setLoading(true);
    setErr('');
    try {
      const r = await searchPlaces(key, name.trim(), '', { size: 6 });
      setResults(r.places);
      if (!r.places.length) setErr('카카오맵에서 못 찾았어요. 지역을 붙여서 적어 보세요. (예: 성수 ○○식당)');
    } catch (e) {
      setErr(e instanceof KakaoError ? e.message : '검색 중 문제가 생겼어요.');
    } finally {
      setLoading(false);
    }
  };

  const canSave = !!(place || name.trim() || link.trim());

  const save = () => {
    const base: WishItem = place
      ? wishFromPlace(place)
      : {
          id: `memo-${Date.now()}`,
          name: name.trim() || `${linkSource(link)}에서 저장한 곳`,
          category: link ? `${linkSource(link)}에서 저장` : '직접 적음',
          address: '',
          memo: '',
          addedAt: new Date().toISOString(),
        };
    onSave({ ...base, link: link.trim() || undefined, memo: memo.trim() });
  };

  return (
    <KeyboardSafe>
      <ScrollView ref={form.ref} style={s.screen} contentContainerStyle={[s.pad, { paddingTop: 56 }]} keyboardShouldPersistTaps="handled">
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
          <Pressable onPress={onCancel} hitSlop={10}>
            <Text style={{ color: C.sub, fontWeight: '600' }}>취소</Text>
          </Pressable>
          <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>가고 싶은 곳 저장</Text>
          <Pressable disabled={!canSave} onPress={save} hitSlop={10}>
            <Text style={{ color: canSave ? C.primary : '#ccc', fontWeight: '800' }}>저장</Text>
          </Pressable>
        </View>

        <Text style={s.h2}>링크 (인스타·블로그 등)</Text>
        <TextInput {...form.field('link')} style={s.input} value={link} onChangeText={setLink} placeholder="게시물 링크를 붙여넣으세요 (선택)" autoCapitalize="none" autoCorrect={false} />
        {!!link && /^https?:\/\//.test(link) && (
          <Pressable onPress={() => Linking.openURL(link)} style={{ marginTop: -4, marginBottom: 4 }}>
            <Text style={{ color: C.primary, fontWeight: '600', fontSize: 13 }}>{linkSource(link)}에서 게시물 열어 가게 이름 확인하기 ›</Text>
          </Pressable>
        )}

        <Text style={s.h2}>가게·장소 이름</Text>
        <TextInput {...form.field('name')} style={s.input} value={name} onChangeText={(v) => { setName(v); setPlace(null); }} placeholder="예: 성수 ○○파스타" returnKeyType="search" onSubmitEditing={key ? find : undefined} />

        {key ? (
          place ? (
            <View style={[s.card, { borderColor: C.primary }]}>
              <Text style={{ fontSize: 12, color: C.primary, fontWeight: '700' }}>✓ 카카오맵 장소 연결됨</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, marginTop: 4 }}>{place.place_name}</Text>
              <Text style={s.sub}>{shortCategory(place.category_name)} · {place.road_address_name || place.address_name}</Text>
              <Pressable onPress={() => setPlace(null)} style={{ marginTop: 8 }}>
                <Text style={{ color: C.sub, fontSize: 12 }}>연결 해제</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Pressable style={[s.btnGhost, { marginTop: 0 }]} onPress={find}>
                {loading ? <ActivityIndicator color={C.primary} /> : <Text style={s.btnGhostText}>🔎 카카오맵에서 찾아 연결하기</Text>}
              </Pressable>
              <Text style={[s.sub, { fontSize: 12, marginTop: 6 }]}>연결하면 나중에 길찾기와 근처 코스 짜기가 돼요</Text>
              {results.map((p) => (
                <Pressable key={p.id} style={[s.card, { marginTop: 10, marginBottom: 0 }]} onPress={() => { setPlace(p); setName(p.place_name); setResults([]); }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>{p.place_name}</Text>
                  <Text style={s.sub}>{shortCategory(p.category_name)} · {p.road_address_name || p.address_name}</Text>
                </Pressable>
              ))}
            </>
          )
        ) : null}
        {!!err && <Text style={{ color: C.primary, marginTop: 10, fontSize: 13 }}>{err}</Text>}

        <Text style={s.h2}>메모</Text>
        <TextInput {...form.field('memo')} style={[s.input, { minHeight: 70 }]} multiline value={memo} onChangeText={setMemo} placeholder="예: 크림파스타 유명, 주말 웨이팅 김" />

        <Pressable style={[s.btn, !canSave && { opacity: 0.4 }]} disabled={!canSave} onPress={save}>
          <Text style={s.btnText}>💝 찜하기</Text>
        </Pressable>
      </ScrollView>
    </KeyboardSafe>
  );
}
