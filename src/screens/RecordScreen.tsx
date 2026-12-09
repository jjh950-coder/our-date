import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Image, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { KeyboardSafe, useFormScroll } from '../keyboard';
import { Stars } from '../Chip';
import { costTotal, DateRecord, daysSince, DEFAULT_NAMES, Names, today, useStored, won } from '../storage';
import { CostEditor, payerLabel } from './CostEditor';
import { CostView } from './CostView';
import { StatsView } from './StatsView';
import { BackupModal } from './BackupModal';
import { keepPhoto } from '../backup';
import { C, s } from '../theme';

export type Draft = Partial<DateRecord>;

export function RecordScreen({ draft, clearDraft }: { draft: Draft | null; clearDraft: () => void }) {
  const [records, setRecords] = useStored<DateRecord[]>('records', []);
  const [anniv, setAnniv] = useStored<string>('anniv', '');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [viewing, setViewing] = useState<DateRecord | null>(null);
  const [annivEdit, setAnnivEdit] = useState(false);
  const [view, setView] = useState<'list' | 'cost' | 'stats'>('list');
  const [backup, setBackup] = useState(false);

  useEffect(() => {
    if (draft) {
      setEditing(draft);
      clearDraft();
    }
  }, [draft]);

  const dday = daysSince(anniv);
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));

  const save = (r: DateRecord) => {
    setRecords((list) => (list.some((x) => x.id === r.id) ? list.map((x) => (x.id === r.id ? r : x)) : [r, ...list]));
    setEditing(null);
    setViewing(null);
  };
  const toggleAgain = (r: DateRecord) => {
    const next = { ...r, again: !r.again };
    setRecords((list) => list.map((x) => (x.id === r.id ? next : x)));
    setViewing(next);
  };
  const remove = (id: string) => {
    setRecords((list) => list.filter((x) => x.id !== id));
    setViewing(null);
  };

  return (
    <View style={s.screen}>
      <View style={{ flexDirection: 'row', marginHorizontal: 20, marginTop: 4, backgroundColor: C.primarySoft, borderRadius: 12, padding: 4 }}>
        {(
          [
            ['list', '📔 기록'],
            ['cost', '💸 정산'],
            ['stats', '📊 통계'],
          ] as const
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setView(k)}
            style={{ flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', backgroundColor: view === k ? '#fff' : 'transparent' }}
          >
            <Text style={{ fontWeight: '700', color: view === k ? C.primary : C.sub }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {view === 'cost' && <CostView records={records} onOpen={setViewing} />}
      {view === 'stats' && <StatsView records={records} anniv={anniv} onBackup={() => setBackup(true)} />}
      {backup && (
        <BackupModal
          onClose={() => setBackup(false)}
          onRestored={(r) => {
            setRecords(r.records);
            setAnniv(r.anniv);
          }}
        />
      )}
      {view === 'list' && (
        <FlatList
          contentContainerStyle={s.pad}
          data={sorted}
          keyExtractor={(r) => r.id}
          ListHeaderComponent={
            <View>
              <Text style={s.h1}>우리의 데이트 📔</Text>
              <Pressable style={[s.card, { backgroundColor: C.primarySoft, borderColor: C.primarySoft, marginTop: 12 }]} onPress={() => setAnnivEdit(true)}>
                {dday && dday > 0 ? (
                  <>
                    <Text style={{ fontSize: 30, fontWeight: '800', color: C.primary }}>D+{dday}</Text>
                    <Text style={s.sub}>
                      {anniv}부터 함께 · 데이트 {records.length}번
                    </Text>
                  </>
                ) : (
                  <Text style={{ color: C.primary, fontWeight: '700' }}>💗 사귄 날을 입력하면 D+day를 보여드려요</Text>
                )}
              </Pressable>
              {annivEdit && (
                <AnnivEditor
                  initial={anniv}
                  onDone={(v) => {
                    setAnniv(v);
                    setAnnivEdit(false);
                  }}
                />
              )}
              <Pressable onPress={() => setBackup(true)} style={{ alignSelf: 'flex-end', paddingVertical: 4 }}>
                <Text style={{ color: C.sub, fontSize: 12 }}>💾 백업 · 복원</Text>
              </Pressable>
              <View style={{ height: 4 }} />
            </View>
          }
          ListEmptyComponent={
            <Text style={[s.sub, { textAlign: 'center', marginTop: 30 }]}>아직 기록이 없어요.{'\n'}아래 + 버튼으로 첫 데이트를 남겨보세요!</Text>
          }
          renderItem={({ item }) => (
            <Pressable style={[s.card, s.row]} onPress={() => setViewing(item)}>
              {item.photos[0] ? (
                <Image source={{ uri: item.photos[0] }} style={{ width: 64, height: 64, borderRadius: 12, marginRight: 12 }} />
              ) : (
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 12,
                    marginRight: 12,
                    backgroundColor: C.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 26 }}>💑</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={s.sub}>
                  {item.date}
                  {item.region ? ` · ${item.region}` : ''}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, marginTop: 2 }} numberOfLines={1}>
                  {item.title || '데이트'}
                </Text>
                <View style={[s.row, { gap: 8 }]}>
                  <Stars value={item.rating} size={14} />
                  {item.again && <Text style={{ fontSize: 12 }}>💗</Text>}
                  {costTotal(item) > 0 && <Text style={[s.sub, { fontSize: 12 }]}>💸 {won(costTotal(item))}</Text>}
                </View>
              </View>
            </Pressable>
          )}
        />
      )}

      {
        <Pressable
          onPress={() => setEditing({})}
          style={{
            position: 'absolute',
            right: 20,
            bottom: 20,
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: C.primary,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 3 },
          }}
        >
          <Text style={{ color: '#fff', fontSize: 30, marginTop: -2 }}>+</Text>
        </Pressable>
      }

      <Modal visible={!!viewing} animationType="slide" onRequestClose={() => setViewing(null)}>
        {viewing && <Detail rec={viewing} onClose={() => setViewing(null)} onEdit={() => setEditing(viewing)} onDelete={() => remove(viewing.id)} onAgain={() => toggleAgain(viewing)} />}
      </Modal>
      <Modal visible={!!editing} animationType="slide" onRequestClose={() => setEditing(null)}>
        {editing && <Editor initial={editing} onCancel={() => setEditing(null)} onSave={save} />}
      </Modal>
    </View>
  );
}

function AnnivEditor({ initial, onDone }: { initial: string; onDone: (v: string) => void }) {
  const [v, setV] = useState(initial);
  const ok = v === '' || daysSince(v) !== null;
  return (
    <View style={s.card}>
      <Text style={[s.sub, { marginBottom: 8 }]}>사귄 날 (예: 2025-03-14)</Text>
      <TextInput style={s.input} value={v} onChangeText={setV} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
      {!ok && <Text style={{ color: C.primary, fontSize: 12 }}>날짜 형식을 확인해 주세요</Text>}
      <Pressable style={[s.btn, !ok && { opacity: 0.4 }]} disabled={!ok} onPress={() => onDone(v.trim())}>
        <Text style={s.btnText}>저장</Text>
      </Pressable>
    </View>
  );
}

function Detail({ rec, onClose, onEdit, onDelete, onAgain }: { rec: DateRecord; onClose: () => void; onEdit: () => void; onDelete: () => void; onAgain: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [names] = useStored<Names>('names', DEFAULT_NAMES);
  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.pad, { paddingTop: 56 }]}>
      <Pressable onPress={onClose}>
        <Text style={{ color: C.primary, fontWeight: '700', marginBottom: 16 }}>‹ 목록</Text>
      </Pressable>
      <Text style={s.sub}>
        {rec.date}
        {rec.region ? ` · ${rec.region}` : ''}
      </Text>
      <Text style={[s.h1, { marginTop: 4 }]}>{rec.title || '데이트'}</Text>
      <Pressable
        onPress={onAgain}
        style={{ alignSelf: 'flex-start', marginVertical: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: C.primary, backgroundColor: rec.again ? C.primary : C.card }}
      >
        <Text style={{ color: rec.again ? '#fff' : C.primary, fontWeight: '700' }}>{rec.again ? '💗 다시 가고 싶어요' : '🤍 다시 가고 싶어요'}</Text>
      </Pressable>
      {rec.again && (
        <Text style={[s.sub, { fontSize: 12, marginBottom: 6 }]}>
          {rec.spots?.length ? `다음 코스 추천 때 ${rec.spots.map((p) => p.place_name).join(', ')}와 비슷하거나 가까운 곳을 먼저 골라요` : '이 기록엔 카카오 장소 정보가 없어서 코스 추천엔 반영이 안 돼요 (코스·찜·검색으로 기록한 곳만 반영돼요)'}
        </Text>
      )}
      <Stars value={rec.rating} />
      {rec.photos.length > 0 && (
        <ScrollView horizontal style={{ marginTop: 16 }} showsHorizontalScrollIndicator={false}>
          {rec.photos.map((p) => (
            <Image key={p.slice(-40)} source={{ uri: p }} style={{ width: 220, height: 220, borderRadius: 16, marginRight: 10 }} />
          ))}
        </ScrollView>
      )}
      {!!rec.places && (
        <>
          <Text style={s.h2}>다녀온 곳</Text>
          <Text style={{ color: C.text, lineHeight: 22 }}>{rec.places}</Text>
        </>
      )}
      {!!rec.memo && (
        <>
          <Text style={s.h2}>메모</Text>
          <Text style={{ color: C.text, lineHeight: 22 }}>{rec.memo}</Text>
        </>
      )}
      {!!rec.costs?.length && (
        <>
          <Text style={s.h2}>데이트 비용 · {won(costTotal(rec))}</Text>
          {rec.costs.map((c) => (
            <View key={c.id} style={[s.row, { justifyContent: 'space-between', paddingVertical: 4 }]}>
              <Text style={{ color: C.text, flex: 1 }} numberOfLines={1}>
                {c.category}
                {c.label ? ` · ${c.label}` : ''} <Text style={s.sub}>({payerLabel(c.payer, names)})</Text>
              </Text>
              <Text style={{ color: C.text, fontWeight: '700' }}>{won(c.amount)}</Text>
            </View>
          ))}
        </>
      )}
      <Pressable style={[s.btn, { marginTop: 28 }]} onPress={onEdit}>
        <Text style={s.btnText}>수정하기</Text>
      </Pressable>
      <Pressable style={s.btnGhost} onPress={() => (confirm ? onDelete() : setConfirm(true))}>
        <Text style={s.btnGhostText}>{confirm ? '정말 삭제할까요? 한 번 더 누르세요' : '삭제'}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Editor({ initial, onCancel, onSave }: { initial: Draft; onCancel: () => void; onSave: (r: DateRecord) => void }) {
  const [r, setR] = useState<DateRecord>({
    id: initial.id ?? String(Date.now()),
    date: initial.date ?? today(),
    title: initial.title ?? '',
    region: initial.region ?? '',
    places: initial.places ?? '',
    rating: initial.rating ?? 5,
    memo: initial.memo ?? '',
    photos: initial.photos ?? [],
    costs: initial.costs ?? [],
    again: initial.again,
    spots: initial.spots,
  });
  const [names] = useStored<Names>('names', DEFAULT_NAMES);
  const itemYs = useRef<Record<string, number>>({});
  const set = <K extends keyof DateRecord>(k: K, v: DateRecord[K]) => setR((p) => ({ ...p, [k]: v }));
  const dateOk = daysSince(r.date) !== null;
  const form = useFormScroll();

  const addPhotos = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.6,
      // 웹에서는 새로고침 후에도 보이도록 사진을 데이터로 저장
      base64: Platform.OS === 'web',
    });
    if (res.canceled) return;
    const uris = await Promise.all(
      res.assets.map((a) => (Platform.OS === 'web' && a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : keepPhoto(a.uri))),
    );
    set('photos', [...r.photos, ...uris].slice(0, 10));
  };

  return (
    <KeyboardSafe>
      <ScrollView ref={form.ref} style={s.screen} contentContainerStyle={[s.pad, { paddingTop: 56 }]} keyboardShouldPersistTaps="handled">
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
          <Pressable onPress={onCancel}>
            <Text style={{ color: C.sub, fontWeight: '600' }}>취소</Text>
          </Pressable>
          <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>데이트 기록</Text>
          <Pressable disabled={!dateOk} onPress={() => onSave({ ...r, date: r.date.trim() })}>
            <Text style={{ color: dateOk ? C.primary : '#ccc', fontWeight: '800' }}>저장</Text>
          </Pressable>
        </View>

        <Text style={s.h2}>날짜</Text>
        <TextInput {...form.field('date')} style={s.input} value={r.date} onChangeText={(v) => set('date', v)} placeholder="YYYY-MM-DD" />
        <Text style={s.h2}>제목</Text>
        <TextInput {...form.field('title')} style={s.input} value={r.title} onChangeText={(v) => set('title', v)} placeholder="예: 성수동 첫 데이트" />
        <Text style={s.h2}>지역</Text>
        <TextInput {...form.field('region')} style={s.input} value={r.region} onChangeText={(v) => set('region', v)} placeholder="예: 부산 해운대" />
        <Text style={s.h2}>다녀온 곳</Text>
        <TextInput
          {...form.field('places')}
          style={[s.input, { minHeight: 70 }]}
          multiline
          value={r.places}
          onChangeText={(v) => set('places', v)}
          placeholder="카페 → 산책 → 저녁"
        />
        <Text style={s.h2}>오늘 데이트 별점</Text>
        <Stars value={r.rating} onChange={(n) => set('rating', n)} size={32} />
        <Text style={s.h2}>데이트 비용</Text>
        <View onLayout={(e) => form.setY('costs', e.nativeEvent.layout.y)}>
          <CostEditor
            items={r.costs ?? []}
            onChange={(v) => set('costs', v)}
            names={names}
            onItemLayout={(id, y) => (itemYs.current[id] = y)}
            onItemFocus={(id) => {
              form.setY(`cost-${id}`, form.getY('costs') + (itemYs.current[id] ?? 0));
              form.focus(`cost-${id}`);
            }}
            onItemBlur={(id) => form.blur(`cost-${id}`)}
          />
        </View>
        <Text style={s.h2}>메모</Text>
        <TextInput
          {...form.field('memo')}
          style={[s.input, { minHeight: 100 }]}
          multiline
          value={r.memo}
          onChangeText={(v) => set('memo', v)}
          placeholder="기억하고 싶은 순간을 남겨보세요"
        />
        <Text style={s.h2}>사진</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {r.photos.map((p, i) => (
            <Pressable
              key={i}
              onPress={() =>
                set(
                  'photos',
                  r.photos.filter((_, j) => j !== i),
                )
              }
            >
              <Image source={{ uri: p }} style={{ width: 90, height: 90, borderRadius: 12, marginRight: 8 }} />
              <Text style={{ position: 'absolute', top: 4, right: 12, color: '#fff', fontWeight: '800', textShadowColor: '#000', textShadowRadius: 3 }}>✕</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={addPhotos}
            style={{
              width: 90,
              height: 90,
              borderRadius: 12,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: C.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: C.primary, fontSize: 28 }}>＋</Text>
          </Pressable>
        </ScrollView>
        <Pressable style={[s.btn, { marginTop: 28 }, !dateOk && { opacity: 0.4 }]} disabled={!dateOk} onPress={() => onSave({ ...r, date: r.date.trim() })}>
          <Text style={s.btnText}>저장하기</Text>
        </Pressable>
      </ScrollView>
    </KeyboardSafe>
  );
}
