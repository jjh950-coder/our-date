import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Backup, exportBackup, pickBackup, restoreBackup, summarize } from '../backup';
import { DateRecord } from '../storage';
import { C, s } from '../theme';

export function BackupModal({ onClose, onRestored }: { onClose: () => void; onRestored: (r: { records: DateRecord[]; anniv: string }) => void }) {
  const [withPhotos, setWithPhotos] = useState(Platform.OS !== 'web');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<Backup | null>(null);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setErr(null);
    setMsg(null);
    try {
      await fn();
    } catch (e: any) {
      setErr(e?.message ?? String(e));
    } finally {
      setBusy(null);
    }
  };

  const doExport = () =>
    run('백업 파일 만드는 중…', async () => {
      const sum = await exportBackup(withPhotos);
      setMsg(`기록 ${sum.records}개 · 찜 ${sum.wishlist}개${sum.photos ? ` · 사진 ${sum.photos}장` : ''}을 담았어요.\n카톡 나에게 보내기, 구글 드라이브, 내 파일 등에 저장해 두세요.`);
    });

  const doPick = () =>
    run('파일 읽는 중…', async () => {
      const b = await pickBackup();
      if (b) setPicked(b);
    });

  const doRestore = (mode: 'merge' | 'replace') =>
    picked &&
    run('복원하는 중…', async () => {
      const r = await restoreBackup(picked, mode);
      onRestored(r);
      setPicked(null);
      setMsg(`복원했어요! 지금 기록은 모두 ${r.records.length}개예요.`);
    });

  const sum = picked ? summarize(picked) : null;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
        <ScrollView style={{ backgroundColor: C.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%' }} contentContainerStyle={s.pad}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <Text style={s.h1}>💾 백업 · 복원</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={{ color: C.sub, fontWeight: '700', fontSize: 16 }}>닫기</Text>
            </Pressable>
          </View>
          <Text style={[s.sub, { marginTop: 6, lineHeight: 19 }]}>
            폰을 바꾸거나 앱을 지웠다 깔아도 데이트 기록이 남도록 파일로 저장해 두세요. 데이트 기록, 비용 정산, 가고 싶은 곳, 사귄 날이 들어가요.
          </Text>

          <Text style={s.h2}>내보내기</Text>
          <View style={s.card}>
            {Platform.OS !== 'web' && (
              <Pressable onPress={() => setWithPhotos(!withPhotos)} style={[s.row, { marginBottom: 10 }]}>
                <Text style={{ fontSize: 18, marginRight: 8 }}>{withPhotos ? '☑️' : '⬜'}</Text>
                <Text style={{ color: C.text, flex: 1 }}>사진도 같이 담기 (파일이 커져요)</Text>
              </Pressable>
            )}
            <Pressable style={s.btn} onPress={doExport} disabled={!!busy}>
              <Text style={s.btnText}>백업 파일 만들기</Text>
            </Pressable>
            <Text style={[s.sub, { marginTop: 8, fontSize: 12 }]}>🔒 카카오·네이버 키는 백업에 넣지 않아요. 새 폰에서는 키 설정에 다시 넣어 주세요.</Text>
          </View>

          <Text style={s.h2}>불러오기</Text>
          <View style={s.card}>
            {!picked ? (
              <Pressable style={s.btnGhost} onPress={doPick} disabled={!!busy}>
                <Text style={s.btnGhostText}>백업 파일 고르기</Text>
              </Pressable>
            ) : (
              <>
                <Text style={{ color: C.text, fontWeight: '700' }}>
                  {sum!.exportedAt.slice(0, 10)} 백업 · 기록 {sum!.records}개 · 찜 {sum!.wishlist}개{sum!.photos ? ` · 사진 ${sum!.photos}장` : ''}
                </Text>
                <Pressable style={[s.btn, { marginTop: 10 }]} onPress={() => doRestore('merge')} disabled={!!busy}>
                  <Text style={s.btnText}>합치기 (지금 기록은 그대로)</Text>
                </Pressable>
                <Pressable style={[s.btnGhost, { marginTop: 8 }]} onPress={() => doRestore('replace')} disabled={!!busy}>
                  <Text style={s.btnGhostText}>백업 내용으로 전부 바꾸기</Text>
                </Pressable>
                <Pressable onPress={() => setPicked(null)} style={{ marginTop: 10, alignItems: 'center' }}>
                  <Text style={{ color: C.sub }}>취소</Text>
                </Pressable>
              </>
            )}
          </View>

          {busy && (
            <View style={[s.row, { marginTop: 4 }]}>
              <ActivityIndicator color={C.primary} />
              <Text style={[s.sub, { marginLeft: 8 }]}>{busy}</Text>
            </View>
          )}
          {msg && <Text style={{ color: '#2E7D4F', marginTop: 4, lineHeight: 20, fontWeight: '600' }}>✓ {msg}</Text>}
          {err && <Text style={{ color: '#E5484D', marginTop: 4, lineHeight: 20 }}>{err}</Text>}
          <View style={{ height: 30 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}
