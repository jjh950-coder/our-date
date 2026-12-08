import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { KeyboardSafe } from '../keyboard';
import { NaverKeys } from '../naver';
import { C, s } from '../theme';

// 카카오 REST 키 + 네이버 검색 키 설정 화면 (키는 이 폰에만 저장)
export function KeySettings({ kakao, naver, onSave, onCancel }: { kakao: string; naver: NaverKeys; onSave: (kakao: string, naver: NaverKeys) => void; onCancel: () => void }) {
  const [k, setK] = useState(kakao);
  const [id, setId] = useState(naver.id);
  const [secret, setSecret] = useState(naver.secret);
  const input = { autoCapitalize: 'none' as const, autoCorrect: false };

  return (
    <KeyboardSafe>
      <ScrollView style={s.screen} contentContainerStyle={[s.pad, { paddingTop: 56 }]} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>키 설정 🔑</Text>
        <Text style={s.sub}>키는 이 폰 안에만 저장돼요.</Text>

        <Text style={s.h2}>카카오 REST API 키 (장소 검색)</Text>
        <TextInput style={s.input} value={k} onChangeText={setK} placeholder="REST API 키" {...input} />

        <Text style={s.h2}>네이버 검색 키 (리뷰 많은 곳 찾기)</Text>
        <Text style={[s.sub, { lineHeight: 20, marginBottom: 8 }]}>
          네이버 클라우드(ncloud.com) → NAVER API HUB 신청 → Subscription에서 이용 신청 → Application 등록에서 "블로그 검색" 선택 → 인증 정보의 Client ID와 Client Secret을 넣어 주세요.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://www.ncloud.com/product/applicationService/naverApiHub')} style={{ marginBottom: 10 }}>
          <Text style={{ color: C.primary, fontWeight: '600' }}>NAVER API HUB 열기 ›</Text>
        </Pressable>
        <TextInput style={s.input} value={id} onChangeText={setId} placeholder="Client ID" {...input} />
        <TextInput style={s.input} value={secret} onChangeText={setSecret} placeholder="Client Secret" {...input} />

        <Pressable style={s.btn} onPress={() => onSave(k.trim(), { id: id.trim(), secret: secret.trim() })}>
          <Text style={s.btnText}>저장</Text>
        </Pressable>
        <Pressable style={s.btnGhost} onPress={onCancel}>
          <Text style={s.btnGhostText}>취소</Text>
        </Pressable>
      </ScrollView>
    </KeyboardSafe>
  );
}
