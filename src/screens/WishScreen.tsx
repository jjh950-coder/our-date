import { useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { AddWishModal } from './AddWishModal';
import { Area } from '../AreaPicker';
import { Chip } from '../Chip';
import { openDirections, openKakaoSearch, openPlace, placeCoord } from '../kakao';
import { today } from '../storage';
import { C, s } from '../theme';
import { MichelinBadge } from './MichelinView';
import { linkSource, useWishlist, WishItem } from '../wishlist';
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
  const listRef = useRef<FlatList<WishItem>>(null);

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
  const data = filter === 'todo' ? todo : done;

  const saveNew = (w: WishItem) => {
    upsert(w);
    setAdding(null);
    setFilter('todo');
  };

  const courseFrom = (w: WishItem) => {
    if (w.place) onCourse({ label: w.name, query: '', near: placeCoord(w.place) });
    else onCourse({ label: w.name, query: w.address ? `${w.address} ${w.name}` : w.name });
  };

  return (
    <View style={s.screen}>
    <FlatList
      ref={listRef}
      onScrollToIndexFailed={() => {}}
      style={s.screen}
      contentContainerStyle={s.pad}
      data={data}
      keyExtractor={(w) => w.id}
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
        </View>
      }
      ListEmptyComponent={
        <Text style={[s.sub, { textAlign: 'center', marginTop: 20, lineHeight: 20 }]}>
          {filter === 'todo' ? '아직 찜한 곳이 없어요.\n맛집 검색이나 코스 추천에서 ♥를 눌러 보세요!' : '다녀온 곳이 아직 없어요'}
        </Text>
      }
      renderItem={({ item: w, index }) => (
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

          {editing === w.id ? (
            <TextInput
              style={[s.input, { marginTop: 10, minHeight: 60 }]}
              multiline
              autoFocus
              value={w.memo}
              onChangeText={(v) => patch(w.id, { memo: v })}
              onBlur={() => setEditing(null)}
              onFocus={() => setTimeout(() => listRef.current?.scrollToIndex({ index, viewPosition: 0.1 }), 350)}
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
      )}
    />
    <Modal visible={adding !== null} animationType="slide" onRequestClose={() => setAdding(null)}>
      {adding !== null && <AddWishModal sharedText={adding} onSave={saveNew} onCancel={() => setAdding(null)} />}
    </Modal>
    </View>
  );
}

function SmallBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: C.primarySoft }}>
      <Text style={{ color: C.primary, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
