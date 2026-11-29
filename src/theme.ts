import { StyleSheet } from 'react-native';

export const C = {
  bg: '#FFF7F8',
  card: '#FFFFFF',
  primary: '#F2557A',
  primarySoft: '#FFE3EA',
  text: '#2B2B33',
  sub: '#7A7A85',
  line: '#F0E3E6',
};

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 20, paddingBottom: 40 },
  h1: { fontSize: 24, fontWeight: '800', color: C.text, marginBottom: 4 },
  h2: { fontSize: 16, fontWeight: '700', color: C.text, marginTop: 18, marginBottom: 8 },
  sub: { fontSize: 13, color: C.sub },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  btnGhost: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: C.primary,
  },
  btnGhostText: { color: C.primary, fontWeight: '700', fontSize: 15 },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: C.text,
    marginBottom: 10,
  },
});
