import { ReactNode, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, LayoutChangeEvent, Platform, ScrollViewInstance, ViewStyle } from 'react-native';

// 키보드가 뜨면 화면을 키보드 위로 밀어 올림 (안드로이드 전체화면 모드에서도 동작)
export function KeyboardSafe({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding">
      {children}
    </KeyboardAvoidingView>
  );
}

// 입력칸을 누르면 그 칸이 키보드 위에 보이도록 스크롤
// 사용: const f = useFormScroll(); <ScrollView ref={f.ref}> ... <TextInput {...f.field('memo')} />
export function useFormScroll(offset = 120) {
  const ref = useRef<ScrollViewInstance>(null);
  const ys = useRef<Record<string, number>>({});
  const focused = useRef<string | null>(null);

  const scrollTo = (k: string | null) => {
    if (!k) return;
    const y = ys.current[k];
    if (y == null) return;
    ref.current?.scrollTo({ y: Math.max(0, y - offset), animated: true });
  };

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setTimeout(() => scrollTo(focused.current), 50));
    return () => show.remove();
  }, []);

  const setY = (k: string, y: number) => {
    ys.current[k] = y;
  };
  const getY = (k: string) => ys.current[k] ?? 0;
  const focus = (k: string) => {
    focused.current = k;
    // 키보드가 이미 떠 있을 때(다른 칸에서 넘어올 때)
    setTimeout(() => scrollTo(k), 250);
  };
  const blur = (k: string) => {
    if (focused.current === k) focused.current = null;
  };

  // 스크롤 내용에 바로 들어 있는 입력칸용
  const field = (k: string) => ({
    onLayout: (e: LayoutChangeEvent) => setY(k, e.nativeEvent.layout.y),
    onFocus: () => focus(k),
    onBlur: () => blur(k),
  });

  return { ref, field, setY, getY, focus, blur };
}

export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return visible;
}
