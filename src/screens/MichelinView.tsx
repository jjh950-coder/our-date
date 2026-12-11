import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { Chip } from '../Chip';
import { getMyCoord } from '../location';
import { Coord, distanceM, ENV_KEY, formatDist, KakaoPlace, openDirections, openKakaoSearch, openPlace, placeCoord } from '../kakao';
import { GRADE_LABEL, GRADE_ORDER, GRADE_SHORT, MICHELIN, MichelinEntry, MichelinGrade, michelinOf, resolvedPlace, resolveEntry, useMichelinVersion } from '../michelin';
import { openNaver } from '../naver';
import { useStored } from '../storage';
import { useWishlist, wishFromPlace } from '../wishlist';
import { C, s } from '../theme';

/** 장소 이름 옆에 붙는 미쉐린 배지 */
export function MichelinBadge({ place, style }: { place: Parameters<typeof michelinOf>[0]; style?: object }) {
  useMichelinVersion();
  const m = michelinOf(place);
  if (!m) return null;
  return <GradePill grade={m.grade} style={style} />;
}

function GradePill({ grade, style }: { grade: MichelinGrade; style?: object }) {
  const star = typeof grade === 'number';
  return (
    <View
      style={[
        { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, marginTop: 4, backgroundColor: star ? '#C8102E' : grade === 'bib' ? '#FFF1E0' : '#F3F0EA' },
        style,
      ]}
    >
      <Text style={{ fontSize: 11, fontWeight: '800', color: star ? '#fff' : grade === 'bib' ? '#C25A00' : '#6B5E4B' }}>{GRADE_SHORT[String(grade)]}</Text>
    </View>
  );
}

type GradeFilter = 'all' | MichelinGrade;
type CityFilter = '전체' | '서울' | '부산';

export function MichelinView() {
  const [savedKey] = useStored<string>('kakaoKey', '');
  const key = savedKey || ENV_KEY;
  useMichelinVersion();
  const wish = useWishlist();
  const [grade, setGrade] = useState<GradeFilter>('all');
  const [city, setCity] = useState<CityFilter>('전체');
  const [me, setMe] = useState<Coord | null>(null);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const cancel = useRef(false);

  const list = useMemo(
    () => MICHELIN.filter((e) => (grade === 'all' || e.grade === grade) && (city === '전체' || e.city === city)),
    [grade, city],
  );

  // 거리순 정렬에 필요한 위치를 카카오에서 찾아요 (한 번 찾으면 저장)
  const resolveAll = async (entries: MichelinEntry[]) => {
    if (!key) return;
    const todo = entries.filter((e) => resolvedPlace(e) === undefined);
    if (!todo.length) return;
    cancel.current = false;
    setProgress({ done: 0, total: todo.length });
    let done = 0;
    const worker = async () => {
      while (todo.length && !cancel.current) {
        const e = todo.shift()!;
        try {
          await resolveEntry(key, e);
        } catch {
          cancel.current = true;
          setErr('카카오 검색이 안 돼서 위치를 다 못 찾았어요. 카카오 키를 확인해 주세요.');
        }
        done++;
        setProgress({ done, total: done + todo.length });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setProgress(null);
  };

  useEffect(() => () => void (cancel.current = true), []);
  useEffect(() => {
    if (me) resolveAll(list);
  }, [me, list]);

  const nearMe = async () => {
    setLocating(true);
    setErr('');
    try {
      setMe(await getMyCoord());
    } catch (e) {
      setErr(e instanceof Error ? e.message : '위치를 가져오지 못했어요.');
    } finally {
      setLocating(false);
    }
  };

  const rows = list
    .map((e) => {
      const p = resolvedPlace(e) ?? null;
      const d = me && p ? distanceM(me, placeCoord(p)) : null;
      return { e, p, d };
    })
    .sort((a, b) => {
      if (me) {
        if (a.d == null && b.d == null) return 0;
        if (a.d == null) return 1;
        if (b.d == null) return -1;
        return a.d - b.d;
      }
      return GRADE_ORDER.indexOf(a.e.grade) - GRADE_ORDER.indexOf(b.e.grade);
    });

  const counts = (g: GradeFilter) => MICHELIN.filter((e) => (g === 'all' || e.grade === g) && (city === '전체' || e.city === city)).length;

  const open = async (e: MichelinEntry, p: KakaoPlace | null, action: 'map' | 'dir' | 'wish') => {
    let place = p;
    if (!place && key) {
      try {
        place = await resolveEntry(key, e);
      } catch {}
    }
    if (!place) {
      if (action === 'map' || action === 'dir') openKakaoSearch(`${e.city} ${e.name}`);
      else setErr(`${e.name}을(를) 카카오에서 찾지 못해 찜하지 못했어요.`);
      return;
    }
    if (action === 'map') openPlace(place);
    else if (action === 'dir') openDirections(place);
    else wish.toggle(wishFromPlace(place));
  };

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={s.pad}
      data={rows}
      keyExtractor={(r) => r.e.key}
      ListHeaderComponent={
        <View>
          <Text style={s.h1}>미쉐린 가이드 맛집 ⭐</Text>
          <Text style={[s.sub, { marginTop: 4, lineHeight: 19 }]}>미쉐린 가이드 서울 & 부산 2026에 오른 식당 {MICHELIN.length}곳이에요. 가이드가 새로 나오면 앱 업데이트로 목록을 바꿔요.</Text>
          <Text style={s.h2}>등급</Text>
          <View style={s.wrap}>
            <Chip label={`전체 ${counts('all')}`} active={grade === 'all'} onPress={() => setGrade('all')} />
            {GRADE_ORDER.map((g) => {
              const n = counts(g);
              return n ? <Chip key={String(g)} label={`${GRADE_LABEL[String(g)]} ${n}`} active={grade === g} onPress={() => setGrade(g)} /> : null;
            })}
          </View>
          <Text style={s.h2}>지역</Text>
          <View style={s.wrap}>
            {(['전체', '서울', '부산'] as const).map((c) => (
              <Chip key={c} label={c} active={city === c} onPress={() => setCity(c)} />
            ))}
          </View>
          <Pressable
            onPress={me ? () => setMe(null) : nearMe}
            style={[s.btnGhost, { marginTop: 14, flexDirection: 'row', justifyContent: 'center', backgroundColor: me ? C.primary : C.card }]}
          >
            {locating ? <ActivityIndicator color={C.primary} /> : <Text style={[s.btnGhostText, me && { color: '#fff' }]}>{me ? '📍 가까운 순으로 보는 중 (끄기)' : '📍 내 위치에서 가까운 순으로 보기'}</Text>}
          </Pressable>
          {!key && <Text style={[s.sub, { marginTop: 8 }]}>카카오 키를 넣으면 거리와 지도 위치까지 보여드려요.</Text>}
          {progress && (
            <Text style={[s.sub, { marginTop: 8 }]}>
              식당 위치 찾는 중… {progress.done}/{progress.total} (처음 한 번만 걸려요)
            </Text>
          )}
          {!!err && <Text style={{ color: C.primary, marginTop: 8 }}>{err}</Text>}
          <View style={{ height: 12 }} />
        </View>
      }
      renderItem={({ item: { e, p, d } }) => {
        const fav = p ? wish.has(p.id) : false;
        return (
          <View style={s.card}>
            <View style={s.row}>
              <Pressable style={{ flex: 1 }} onPress={() => open(e, p, 'map')}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{e.name}</Text>
                <GradePill grade={e.grade} />
                <Text style={{ marginTop: 6, fontSize: 12, color: C.primary, fontWeight: '600' }}>
                  {e.cuisine} · {e.city}
                  {d != null ? `  ·  ${formatDist(d)}` : ''}
                </Text>
                {p ? (
                  <Text style={[s.sub, { marginTop: 4 }]}>{p.road_address_name || p.address_name}</Text>
                ) : p === null && resolvedPlace(e) === null ? (
                  <Text style={[s.sub, { marginTop: 4 }]}>카카오맵에서 정확한 위치를 못 찾았어요</Text>
                ) : null}
              </Pressable>
              <Pressable onPress={() => open(e, p, 'wish')} hitSlop={12} style={{ padding: 8 }}>
                <Text style={{ fontSize: 26, color: fav ? C.primary : '#D5D5DA' }}>{fav ? '♥' : '♡'}</Text>
              </Pressable>
            </View>
            <View style={[s.row, { gap: 8, marginTop: 10 }]}>
              <SmallBtn label="지도" onPress={() => open(e, p, 'map')} />
              <SmallBtn label="네이버" onPress={() => openNaver(p ?? { place_name: e.name, address_name: `${e.city} ${e.city}` })} />
              <SmallBtn label="길찾기" onPress={() => open(e, p, 'dir')} />
            </View>
          </View>
        );
      }}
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
