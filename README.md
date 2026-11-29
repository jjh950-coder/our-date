# 우리 데이트 (데이트 코스 추천 · 맛집 · 기록 앱)

Expo(React Native) 프로토타입. 아이폰/안드로이드/웹에서 동작합니다.

## 폰에서 실행하기
1. 컴퓨터에 Node.js 설치
2. 이 폴더에서 `npm install`
3. `npx expo start` 실행 후 나오는 QR코드를 폰의 **Expo Go** 앱으로 스캔

## 구조
- `App.tsx` 하단 탭 (코스 추천 / 맛집 / 기록)
- `src/data.ts` 지역·장소·맛집 예시 데이터, 코스 생성 로직
- `src/screens/` 각 화면
- `src/storage.ts` 폰 안 저장(AsyncStorage)

## 카카오맵 검색
맛집 탭 > 카카오맵 검색에서 REST API 키를 입력하면 실제 장소를 검색합니다 (키는 폰에만 저장).
또는 `.env.example`을 `.env`로 복사해 `EXPO_PUBLIC_KAKAO_REST_KEY`에 키를 넣어도 됩니다.
키 발급: developers.kakao.com > 내 애플리케이션 > 앱 추가 > 앱 키의 REST API 키, 제품 설정에서 카카오맵 사용 ON.

코스 추천과 추천 맛집 목록은 예시 데이터입니다.
