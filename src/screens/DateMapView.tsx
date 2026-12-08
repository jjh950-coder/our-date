import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { geocodeRecord, placeNames } from '../geocode';
import { ENV_KEY, KakaoError } from '../kakao';
import { MapCanvas } from '../MapCanvas';
import { MapPoint } from '../mapHtml';
import { DateRecord, useStored } from '../storage';
import { C, s } from '../theme';

export function DateMapView({ records, setRecords, onOpen }: { records: DateRecord[]; setRecords: (fn: (l: DateRecord[]) => DateRecord[]) => void; onOpen: (r: DateRecord) => void }) {
  const [restKey] = useStored<string>('kakaoKey', '');
  const [jsKey, setJsKey, jsLoaded] = useStored<string>('kakaoJsKey', '');
  const key = restKey || ENV_KEY;
  const [keyEdit, setKeyEdit] = useState(false);
  const [mapError, setMapError] = useState('');
  const [finding, setFinding] = useState<string | null>(null);
  const [findErr, setFindErr] = useState('');
  const running = useRef(false);
  const [pageScroll, setPageScroll] = useState(true); // 지도를 만지는 동안엔 화면 스크롤 멈춤

  // 위치가 없는 기록은 다녀온 곳 글자로 위치 찾기 (한 번만)
  const todo = records.filter((r) => !r.pins?.length && !r.pinsChecked && placeNames(r).length > 0);
  useEffect(() => {
    if (!key || running.current || todo.length === 0) return;
    running.current = true;
    (async () => {
      for (const r of todo) {
        setFinding(r.title || r.date);
        try {
          const pins = await geocodeRecord(key, r);
          setRecords((l) => l.map((x) => (x.id === r.id ? { ...x, pins, pinsAuto: true, pinsChecked: true } : x)));
        } catch (e) {
          setFindErr(e instanceof KakaoError ? e.message : '위치를 찾다가 문제가 생겼어요.');
          break;
        }
      }
      setFinding(null);
      running.current = false;
    })();
  }, [key, todo.length]);

  const points: MapPoint[] = useMemo(
    () => records.flatMap((r) => (r.pins ?? []).map((p) => ({ id: r.id, name: p.name, label: `${r.date.slice(2).replace(/-/g, '.')} ${r.title || ''}`.trim(), x: p.x, y: p.y }))),
    [records],
  );
  const placeCount = new Set(points.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)).size;
  const regions = new Set(records.map((r) => r.region.replace('📍', '').trim().split(' ').slice(0, 2).join(' ')).filter(Boolean));
  const noPin = records.filter((r) => !r.pins?.length && (r.pinsChecked || placeNames(r).length === 0));

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled" scrollEnabled={pageScroll}>
      <Text style={s.h1}>데이트 지도 🗺️</Text>
      <Text style={s.sub}>
        함께 다녀온 곳 {placeCount}곳{regions.size ? ` · ${regions.size}개 지역` : ''}
      </Text>

      {finding && (
        <View style={[s.row, { gap: 8, marginTop: 10 }]}>
          <ActivityIndicator color={C.primary} />
          <Text style={s.sub}>"{finding}" 장소 위치 찾는 중…</Text>
        </View>
      )}
      {!!findErr && <Text style={{ color: C.primary, marginTop: 10, fontSize: 13 }}>{findErr}</Text>}
      {!key && <Text style={[s.sub, { marginTop: 10, fontSize: 12 }]}>맛집 탭에서 카카오 REST 키를 넣으면 예전 기록의 장소 위치도 자동으로 찾아줘요.</Text>}

      <View
        style={{ marginTop: 14 }}
        onTouchStart={() => jsKey && setPageScroll(false)}
        onTouchEnd={() => setPageScroll(true)}
        onTouchCancel={() => setPageScroll(true)}
      >
        {jsLoaded && jsKey && !keyEdit ? (
          mapError ? (
            <MapHelp error={mapError} onRetry={() => setMapError('')} onEditKey={() => setKeyEdit(true)} />
          ) : (
            <MapCanvas
              jsKey={jsKey}
              points={points}
              height={420}
              onOpen={(id) => {
                const r = records.find((x) => x.id === id);
                if (r) onOpen(r);
              }}
              onError={setMapError}
            />
          )
        ) : jsLoaded ? (
          <JsKeySetup
            initial={jsKey}
            onSave={(k) => {
              setJsKey(k);
              setKeyEdit(false);
              setMapError('');
            }}
            onCancel={jsKey ? () => setKeyEdit(false) : undefined}
          />
        ) : null}
      </View>
      {!!jsKey && !keyEdit && (
        <Pressable onPress={() => setKeyEdit(true)} style={{ alignSelf: 'flex-end', marginTop: 6 }}>
          <Text style={{ color: C.sub, fontSize: 12 }}>지도 키 설정</Text>
        </Pressable>
      )}

      <Text style={s.h2}>다녀온 곳</Text>
      {points.length === 0 && <Text style={s.sub}>아직 지도에 표시할 곳이 없어요. 코스 추천이나 찜에서 기록하면 위치가 같이 저장돼요.</Text>}
      {[...records]
        .filter((r) => r.pins?.length)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((r) => (
          <Pressable key={r.id} style={[s.card, { paddingVertical: 12 }]} onPress={() => onOpen(r)}>
            <Text style={s.sub}>
              {r.date}
              {r.region ? ` · ${r.region}` : ''}
            </Text>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 2 }}>{r.title || '데이트'}</Text>
            <Text style={[s.sub, { marginTop: 4 }]}>📍 {(r.pins ?? []).map((p) => p.name).join(' · ')}</Text>
          </Pressable>
        ))}
      {noPin.length > 0 && <Text style={[s.sub, { fontSize: 12, marginTop: 4 }]}>위치를 못 찾은 기록 {noPin.length}개는 지도에 안 나와요. 기록에서 다녀온 곳에 가게 이름을 적으면 다시 찾아봐요.</Text>}
    </ScrollView>
  );
}

function MapHelp({ error, onRetry, onEditKey }: { error: string; onRetry: () => void; onEditKey: () => void }) {
  return (
    <View style={[s.card, { backgroundColor: C.primarySoft, borderColor: C.primarySoft }]}>
      <Text style={{ color: C.primary, fontWeight: '800' }}>{error}</Text>
      <Text style={[s.sub, { marginTop: 6, lineHeight: 20 }]}>
        카카오 개발자 사이트 → 내 애플리케이션 → 이 앱 → 앱 설정 → 플랫폼 → Web 사이트 도메인에 http://localhost 가 등록돼 있는지, 넣은 키가 JavaScript 키가 맞는지 확인해 주세요.
      </Text>
      <View style={[s.row, { gap: 8, marginTop: 10 }]}>
        <Pressable style={[s.btn, { flex: 1, marginTop: 0 }]} onPress={onRetry}>
          <Text style={s.btnText}>다시 시도</Text>
        </Pressable>
        <Pressable style={[s.btnGhost, { flex: 1, marginTop: 0 }]} onPress={onEditKey}>
          <Text style={s.btnGhostText}>키 바꾸기</Text>
        </Pressable>
      </View>
    </View>
  );
}

function JsKeySetup({ initial, onSave, onCancel }: { initial: string; onSave: (k: string) => void; onCancel?: () => void }) {
  const [v, setV] = useState(initial);
  return (
    <View style={s.card}>
      <Text style={{ fontWeight: '800', color: C.text, fontSize: 16 }}>🔑 지도 연결 (한 번만)</Text>
      <Text style={[s.sub, { marginTop: 6, lineHeight: 20 }]}>
        1. developers.kakao.com → 내 애플리케이션 → 우리 데이트 앱{'\n'}
        2. 앱 키에서 <Text style={{ fontWeight: '700' }}>JavaScript 키</Text> 복사 (REST 키 아님){'\n'}
        3. 앱 설정 → 플랫폼 → <Text style={{ fontWeight: '700' }}>Web 사이트 도메인</Text>에 http://localhost 추가
      </Text>
      <Pressable onPress={() => Linking.openURL('https://developers.kakao.com/console/app')}>
        <Text style={{ color: C.primary, fontWeight: '600', marginTop: 8 }}>카카오 개발자 사이트 열기 ›</Text>
      </Pressable>
      <TextInput style={[s.input, { marginTop: 12 }]} value={v} onChangeText={setV} placeholder="JavaScript 키" autoCapitalize="none" autoCorrect={false} />
      <Pressable style={[s.btn, { marginTop: 0 }, !v.trim() && { opacity: 0.4 }]} disabled={!v.trim()} onPress={() => onSave(v.trim())}>
        <Text style={s.btnText}>저장하고 지도 보기</Text>
      </Pressable>
      {onCancel && (
        <Pressable style={s.btnGhost} onPress={onCancel}>
          <Text style={s.btnGhostText}>취소</Text>
        </Pressable>
      )}
    </View>
  );
}
