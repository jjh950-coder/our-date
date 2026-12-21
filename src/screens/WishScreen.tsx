import { useEffect, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { AddWishModal } from './AddWishModal';
import { Area } from '../AreaPicker';
import { Chip } from '../Chip';
import { openDirections, openKakaoSearch, openPlace, placeCoord } from '../kakao';
import { today } from '../storage';
import { C, s } from '../theme';
import { MichelinBadge } from './MichelinView';
import { linkSource, NO_REGION, useWishlist, WishItem, wishRegion } from '../wishlist';
import { useKeyboardScroll } from '../keyboard';
import { openNaver } from '../naver';

type Props = {
  onFind: () => void; // 맛집/장소 검색 탭으로
  onCourse: (a: Area) => void; // 이 장소 근처로 코스 짜기
  onVisited: (w: WishItem) => void; // 기록으로 옮기기
  sharedText: string | null; // 다른 앱에서 공유받은 글
  onSharedDone: () => void;
};

export function WishScreen({ onFind, onCourse, onVisited, sharedText, onSharedDone }: Props) {
  const { list, patch, remove, upsert } = useWishlist();
  const [adding, setAdding] = useState<string | null>(null);
  const kb = useKeyboardScroll<FlatList<Row>>();
  const [folder, setFolder] = useState<string | null>(null); // null = 폴더 목록, '*' = 전체
  const [moving, setMoving] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState('');
  // 폴더 바꾸기에서 고를 수 있는 폴더 (지금 있는 폴더 + 자주 가는 지역)
  const allFolders = Array.from(new Set([...list.map((w) => wishRegion(w).folder).filter((f) => f !== NO_REGION), '서울', '부산', '가평', '일산', '고양', '수원', '인천', '강릉', '속초', '제주', '서귀포']));
  const moveTo = (id: string, f: string) => {
    patch(id, { folder: f });
    setMoving(null);
    setNewFolder('');
  };

  useEffect(() => {
    if (sharedText) {
      setAdding(sharedText);
      onSharedDone();
    }
  }, [sharedText]);
  const [filter, setFilter] = useState<'todo' | 'done'>('todo');
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const todo = list.filter((w) => !w.visitedAt);
  const done = list.filter((w) => w.visitedAt);
  const base = filter === 'todo' ? todo : done;

  // 지역별 폴더
  const folders = new Map<string, number>();
  for (const w of base) {
    const f = wishRegion(w).folder;
    folders.set(f, (folders.get(f) ?? 0) + 1);
  }
  const folderList = [...folders.entries()].sort((a, b) => {
    if (a[0] === NO_REGION) return 1;
    if (b[0] === NO_REGION) return -1;
    return b[1] - a[1] || a[0].localeCompare(b[0]);
  });
  const openFolder = folder && (folder === '*' || folders.has(folder)) ? folder : null;

  // 폴더 안에서는 구·시별로 묶어서 보여줘요
  const rows: Row[] = [];
  if (openFolder) {
    const items = base
      .filter((w) => openFolder === '*' || wishRegion(w).folder === openFolder)
      .map((w) => ({ w, r: wishRegion(w) }))
      .sort((a, b) => (openFolder === '*' ? a.r.folder.localeCompare(b.r.folder) : 0) || a.r.sub.localeCompare(b.r.sub));
    let last = '';
    for (const { w, r } of items) {
      const head = openFolder === '*' ? `${r.folder}${r.sub ? ' ' + r.sub : ''}` : r.sub;
      if (head !== last) {
        if (head) rows.push({ kind: 'head', key: `h-${head}`, label: head, n: items.filter((x) => (openFolder === '*' ? `${x.r.folder}${x.r.sub ? ' ' + x.r.sub : ''}` : x.r.sub) === head).length });
        last = head;
      }
      rows.push({ kind: 'item', key: w.id, w });
    }
  }

  const saveNew = (w: WishItem) => {
    upsert(w);
    setAdding(null);
    setFilter('todo');
  };

  const courseFrom = (w: WishItem) => {
    if (w.place) onCourse({ label: w.name, query: '', near: placeCoord(w.place) });
    else onCourse({ label: w.name, query: w.address ? `${w.address} ${w.name}` : w.name });
  };

  const renderCard = (w: WishItem) => (
        <View style={[s.card, w.visitedAt && { opacity: 0.75 }]}>
          <View style={[s.row, { alignItems: 'flex-start' }]}>
            <Pressable style={{ flex: 1 }} onPress={() => (w.place ? openPlace(w.place) : openKakaoSearch(w.name))}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>{w.name}</Text>
              {w.place && <MichelinBadge place={w.place} />}
              <Text style={{ marginTop: 4, fontSize: 12, color: C.primary, fontWeight: '600' }}>
                {w.category}
                {w.visitedAt ? ` · ${w.visitedAt.slice(0, 10)} 다녀옴 ✓` : ''}
              </Text>
              {!!w.address && <Text style={[s.sub, { marginTop: 4 }]}>{w.address}</Text>}
            </Pressable>
            <Pressable
              hitSlop={10}
              onPress={() => (confirmDel === w.id ? remove(w.id) : setConfirmDel(w.id))}
              style={{ paddingLeft: 8 }}
            >
              <Text style={{ color: confirmDel === w.id ? C.primary : C.sub, fontSize: 12, fontWeight: '600' }}>{confirmDel === w.id ? '삭제할까요?' : '삭제'}</Text>
            </Pressable>
          </View>

          <Pressable onPress={() => setMoving(moving === w.id ? null : w.id)} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
            <Text style={{ fontSize: 12, color: C.sub }}>
              📁 {wishRegion(w).folder}
              {wishRegion(w).sub ? ` ${wishRegion(w).sub}` : ''} · 폴더 바꾸기
            </Text>
          </Pressable>
          {moving === w.id && (
            <View style={[s.wrap, { marginTop: 6 }]}>
              {allFolders.map((p) => (
                <Chip key={p} label={p} active={wishRegion(w).folder === p} onPress={() => moveTo(w.id, p)} />
              ))}
              {w.folder && (
                <Chip
                  label="주소대로 자동"
                  active={false}
                  onPress={() => {
                    patch(w.id, { folder: undefined });
                    setMoving(null);
                  }}
                />
              )}
              <View style={[s.row, { gap: 8, marginTop: 6, width: '100%' }]}>
                <TextInput
                  style={[s.input, { flex: 1, marginBottom: 0, paddingVertical: 8 }]}
                  value={newFolder}
                  onChangeText={setNewFolder}
                  onFocus={kb.onInputFocus}
                  placeholder="새 폴더 이름 (예: 파주)"
                  returnKeyType="done"
                  onSubmitEditing={() => newFolder.trim() && moveTo(w.id, newFolder.trim())}
                />
                <Pressable
                  onPress={() => newFolder.trim() && moveTo(w.id, newFolder.trim())}
                  style={{ backgroundColor: C.primary, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700' }}>옮기기</Text>
                </Pressable>
              </View>
            </View>
          )}

          {editing === w.id ? (
            <TextInput
              style={[s.input, { marginTop: 10, minHeight: 60 }]}
              multiline
              autoFocus
              value={w.memo}
              onChangeText={(v) => patch(w.id, { memo: v })}
              onBlur={() => setEditing(null)}
              onFocus={kb.onInputFocus}
              placeholder="예: 주말 저녁엔 웨이팅 길대, 기념일에 가자"
            />
          ) : (
            <Pressable onPress={() => setEditing(w.id)}>
              <Text style={{ marginTop: 10, color: w.memo ? C.text : C.sub, fontSize: 13, lineHeight: 19 }}>{w.memo ? `📝 ${w.memo}` : '📝 메모 남기기'}</Text>
            </Pressable>
          )}

          {!!w.link && (
            <Pressable onPress={() => Linking.openURL(w.link!)} style={{ marginTop: 8 }}>
              <Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>📷 {linkSource(w.link)} 게시물 다시 보기 ›</Text>
            </Pressable>
          )}
          <View style={[s.row, { gap: 8, marginTop: 10 }]}>
            {w.place ? <SmallBtn label="길찾기" onPress={() => openDirections(w.place!)} /> : <SmallBtn label="지도" onPress={() => openKakaoSearch(w.name)} />}
            <SmallBtn label="네이버" onPress={() => openNaver(w.place ?? { place_name: w.name, address_name: w.address })} />
            <SmallBtn label="근처 코스" onPress={() => courseFrom(w)} />
            {w.visitedAt ? (
              <SmallBtn label="안 간 걸로" onPress={() => patch(w.id, { visitedAt: undefined })} />
            ) : (
              <SmallBtn
                label="다녀왔어요"
                onPress={() => {
                  patch(w.id, { visitedAt: today() });
                  onVisited(w);
                }}
              />
            )}
          </View>
        </View>
  );

  return (
    <View style={s.screen}>
    <FlatList
      ref={kb.ref}
      onScroll={kb.onScroll}
      scrollEventThrottle={16}
      style={s.screen}
      contentContainerStyle={s.pad}
      data={rows}
      keyExtractor={(r) => r.key}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={s.h1}>가고 싶은 곳 💝</Text>
          <Text style={s.sub}>같이 가보고 싶은 곳을 모아두고, 다녀오면 기록으로 남겨요</Text>

          <Pressable style={[s.btn, { marginTop: 14 }]} onPress={() => setAdding('')}>
            <Text style={s.btnText}>＋ 가고 싶은 곳 추가 (링크 붙여넣기)</Text>
          </Pressable>
          <Text style={[s.sub, { fontSize: 12, marginTop: 8, lineHeight: 18 }]}>💡 인스타에서 게시물 → 공유(종이비행기) → 더보기/다른 앱 → '우리 데이트'를 누르면 바로 여기로 와요</Text>
          <Pressable style={s.btnGhost} onPress={onFind}>
            <Text style={s.btnGhostText}>🔎 카카오맵에서 찾아서 ♥ 찜하기</Text>
          </Pressable>

          <View style={[s.wrap, { marginTop: 16, marginBottom: 12 }]}>
            <Chip label={`가볼 곳 ${todo.length}`} active={filter === 'todo'} onPress={() => setFilter('todo')} />
            <Chip label={`다녀온 곳 ${done.length}`} active={filter === 'done'} onPress={() => setFilter('done')} />
          </View>

          {!openFolder && base.length > 0 && (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {folderList.map(([f, n]) => (
                  <Pressable
                    key={f}
                    onPress={() => setFolder(f)}
                    style={{ width: '47.5%', backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 16, paddingHorizontal: 14 }}
                  >
                    <Text style={{ fontSize: 26 }}>{f === NO_REGION ? '🗂️' : '📁'}</Text>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, marginTop: 6 }}>{f}</Text>
                    <Text style={[s.sub, { marginTop: 2 }]}>
                      {n}곳{subNames(base, f)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={() => setFolder('*')} style={{ marginTop: 14, alignItems: 'center' }}>
                <Text style={{ color: C.primary, fontWeight: '700' }}>전체 {base.length}곳 한 번에 보기 ›</Text>
              </Pressable>
            </>
          )}

          {openFolder && (
            <View style={[s.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
              <Pressable onPress={() => setFolder(null)} hitSlop={10}>
                <Text style={{ color: C.primary, fontWeight: '700' }}>← 폴더 목록</Text>
              </Pressable>
              <Text style={{ fontSize: 17, fontWeight: '800', color: C.text }}>
                {openFolder === '*' ? '전체' : `📁 ${openFolder}`} · {rows.filter((r) => r.kind === 'item').length}곳
              </Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        base.length === 0 ? (
          <Text style={[s.sub, { textAlign: 'center', marginTop: 20, lineHeight: 20 }]}>
            {filter === 'todo' ? '아직 찜한 곳이 없어요.\n맛집 검색이나 코스 추천에서 ♥를 눌러 보세요!' : '다녀온 곳이 아직 없어요'}
          </Text>
        ) : undefined
      }
      renderItem={({ item: row }) =>
        row.kind === 'head' ? (
          <Text style={{ fontSize: 14, fontWeight: '800', color: C.sub, marginTop: 10, marginBottom: 8 }}>
            📍 {row.label} <Text style={{ fontWeight: '600' }}>{row.n}</Text>
          </Text>
        ) : (
          renderCard(row.w)
        )
      }
    />
    <Modal visible={adding !== null} animationType="slide" onRequestClose={() => setAdding(null)}>
      {adding !== null && <AddWishModal sharedText={adding} onSave={saveNew} onCancel={() => setAdding(null)} />}
    </Modal>
    </View>
  );
}

type Row = { kind: 'head'; key: string; label: string; n: number } | { kind: 'item'; key: string; w: WishItem };

function subNames(list: WishItem[], folder: string) {
  const subs = new Map<string, number>();
  for (const w of list) {
    const r = wishRegion(w);
    if (r.folder === folder && r.sub) subs.set(r.sub, (subs.get(r.sub) ?? 0) + 1);
  }
  const names = [...subs.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  if (!names.length) return '';
  return ` · ${names.slice(0, 2).join(', ')}${names.length > 2 ? ` 외 ${names.length - 2}` : ''}`;
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: C.primarySoft }}>
      <Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
