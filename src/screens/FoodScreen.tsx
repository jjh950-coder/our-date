import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Chip } from '../Chip';
import { FOODS, REGIONS, RESTAURANTS } from '../data';
import { C, s } from '../theme';
import { KakaoPlace } from '../kakao';
import { KakaoSearch, SearchPreset } from './KakaoSearch';
import { FoodWorldCup } from './FoodWorldCup';
import { useWishlist } from '../wishlist';

function SampleFood() {
  const [region, setRegion] = useState<string>('전체');
  const [food, setFood] = useState('전체');
  const [onlyFav, setOnlyFav] = useState(false);
  const wish = useWishlist();
  const favs = wish.list.filter((w) => w.id.startsWith('sample-')).map((w) => w.id.slice(7));

  const list = RESTAURANTS.filter(
    (r) =>
      (region === '전체' || r.region === region) &&
      (food === '전체' || r.food === food) &&
      (!onlyFav || favs.includes(r.id)),
  );

  const toggle = (id: string) => {
    const r = RESTAURANTS.find((x) => x.id === id)!;
    wish.toggle({ id: `sample-${r.id}`, name: r.name, category: r.food, address: r.region, memo: '', addedAt: new Date().toISOString() });
  };

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={s.pad}
      data={list}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={
        <View>
          <Text style={s.h1}>데이트 맛집 🍝</Text>
          <Text style={s.sub}>마음에 드는 곳은 ♥ 눌러 찜해 두세요</Text>
          <Text style={s.h2}>지역</Text>
          <View style={s.wrap}>
            {['전체', ...REGIONS].map((r) => (
              <Chip key={r} label={r} active={r === region} onPress={() => setRegion(r)} />
            ))}
          </View>
          <Text style={s.h2}>음식</Text>
          <View style={s.wrap}>
            {FOODS.map((f) => (
              <Chip key={f} label={f} active={f === food} onPress={() => setFood(f)} />
            ))}
            <Chip label={`♥ 찜 ${favs.length}`} active={onlyFav} onPress={() => setOnlyFav((v) => !v)} />
          </View>
          <View style={{ height: 16 }} />
        </View>
      }
      ListEmptyComponent={<Text style={[s.sub, { textAlign: 'center', marginTop: 20 }]}>조건에 맞는 곳이 없어요</Text>}
      renderItem={({ item }) => {
        const fav = favs.includes(item.id);
        return (
          <View style={[s.card, s.row]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{item.name}</Text>
              <Text style={[s.sub, { marginTop: 4 }]}>{item.desc}</Text>
              <Text style={{ marginTop: 6, fontSize: 12, color: C.primary, fontWeight: '600' }}>
                {item.region} · {item.food} · 1인 {item.price}
              </Text>
              <View style={[s.wrap, { marginTop: 8, gap: 6 }]}>
                {item.tags.map((t) => (
                  <Text key={t} style={{ fontSize: 11, color: C.sub, backgroundColor: C.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' }}>
                    #{t}
                  </Text>
                ))}
              </View>
            </View>
            <Pressable onPress={() => toggle(item.id)} hitSlop={12} style={{ padding: 8 }}>
              <Text style={{ fontSize: 26, color: fav ? C.primary : '#D5D5DA' }}>{fav ? '♥' : '♡'}</Text>
            </Pressable>
          </View>
        );
      }}
    />
  );
}

export function FoodScreen({ onRecord }: { onRecord: (p: KakaoPlace) => void }) {
  const [mode, setMode] = useState<'search' | 'sample' | 'cup'>('search');
  const [preset, setPreset] = useState<SearchPreset | null>(null);
  return (
    <View style={s.screen}>
      <View style={{ flexDirection: 'row', marginHorizontal: 20, marginTop: 4, backgroundColor: C.primarySoft, borderRadius: 12, padding: 4 }}>
        {([['search', '카카오맵 검색'], ['cup', '🏆 월드컵'], ['sample', '추천 맛집']] as const).map(([k, label]) => (
          <Pressable key={k} onPress={() => {
            setMode(k);
            setPreset(null);
          }} style={{ flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', backgroundColor: mode === k ? '#fff' : 'transparent' }}>
            <Text style={{ fontWeight: '700', color: mode === k ? C.primary : C.sub }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {mode === 'search' && <KakaoSearch onRecord={onRecord} preset={preset} />}
      {mode === 'cup' && (
        <FoodWorldCup
          onSearch={(m, nearMe) => {
            setPreset({ q: m.q, nearMe, n: Date.now() });
            setMode('search');
          }}
        />
      )}
      {mode === 'sample' && <SampleFood />}
    </View>
  );
}
