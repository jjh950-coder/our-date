import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Chip } from './Chip';
import { Coord, regionName } from './kakao';
import { getMyCoord } from './location';
import { C, s } from './theme';

// 지역: 글자로 입력한 곳(query) 또는 내 위치(near)
export type Area = { label: string; query: string; near?: Coord };

export const POPULAR_AREAS = [
  '서울 성수동', '서울 연남동', '서울 잠실', '서울 익선동', '부산 해운대', '부산 서면', '부산 광안리',
  '대구 동성로', '대전 둔산동', '광주 동명동', '인천 송도', '수원 행궁동', '전주 한옥마을',
  '강릉 안목해변', '경주 황리단길', '여수 낭만포차', '제주 애월', '제주 서귀포',
];

export function AreaPicker({ apiKey, value, onChange, onSubmit }: { apiKey: string; value: Area | null; onChange: (a: Area | null) => void; onSubmit?: (a: Area) => void }) {
  const [text, setText] = useState(value && !value.near ? value.query : '');
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState('');

  const setQuery = (q: string, submit = false) => {
    setText(q);
    const a = q.trim() ? { label: q.trim(), query: q.trim() } : null;
    onChange(a);
    if (submit && a) onSubmit?.(a);
  };

  const useMyLocation = async () => {
    setLocating(true);
    setErr('');
    try {
      const near = await getMyCoord();
      let label = '내 주변';
      try {
        const n = await regionName(apiKey, near);
        if (n) label = n;
      } catch {}
      setText('');
      const a = { label: `📍 ${label}`, query: '', near };
      onChange(a);
      onSubmit?.(a);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '위치를 가져오지 못했어요.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <View>
      <View style={[s.row, { gap: 8 }]}>
        <TextInput
          style={[s.input, { flex: 1, minWidth: 0, width: 0, marginBottom: 0 }]}
          value={text}
          onChangeText={(v) => setQuery(v)}
          placeholder="어디서? 예: 부산 해운대, 전주, 홍대"
          returnKeyType="search"
          onSubmitEditing={() => setQuery(text, true)}
        />
        <Pressable onPress={useMyLocation} style={{ borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', alignSelf: 'stretch', borderWidth: 1, borderColor: C.primary, backgroundColor: value?.label.startsWith('📍') ? C.primary : C.card }}>
          {locating ? <ActivityIndicator color={C.primary} /> : <Text style={{ color: value?.label.startsWith('📍') ? '#fff' : C.primary, fontWeight: '700' }}>📍 내 위치</Text>}
        </Pressable>
      </View>
      {value?.near && <Text style={{ marginTop: 6, color: C.primary, fontWeight: '600', fontSize: 13 }}>{value.label} 기준으로 찾아요</Text>}
      {!!err && <Text style={{ marginTop: 6, color: C.primary, fontSize: 13 }}>{err}</Text>}
      <View style={[s.wrap, { marginTop: 10 }]}>
        {POPULAR_AREAS.map((a) => (
          <Chip key={a} label={a} active={!value?.near && value?.query === a} onPress={() => setQuery(a, true)} />
        ))}
      </View>
    </View>
  );
}
