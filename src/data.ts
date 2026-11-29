// 예시 데이터입니다. 실제 장소 검색(카카오/네이버 API)은 다음 단계에서 연결합니다.

export type Mood = '감성' | '활동적' | '실내' | '저예산';
export const MOODS: Mood[] = ['감성', '활동적', '실내', '저예산'];

export type Step = '카페' | '놀거리' | '식사' | '밤';
export const STEPS: Step[] = ['카페', '놀거리', '식사', '밤'];

export type Spot = {
  name: string;
  step: Step;
  moods: Mood[];
  desc: string;
  price: string; // 1인 예상
};

export type Restaurant = {
  id: string;
  name: string;
  region: string;
  food: string;
  desc: string;
  price: string;
  tags: string[];
};

export const REGIONS = ['성수', '홍대·연남', '강남', '종로·익선', '잠실', '한남·이태원'];
export const FOODS = ['전체', '한식', '양식', '일식', '중식', '아시안', '디저트'];

export const SPOTS: Record<string, Spot[]> = {
  '성수': [
    { name: '대형 창고형 카페', step: '카페', moods: ['감성', '실내'], desc: '공장을 개조한 넓은 카페. 사진 찍기 좋아요.', price: '7천원' },
    { name: '골목 핸드드립 카페', step: '카페', moods: ['감성', '저예산'], desc: '작고 조용한 동네 카페에서 이야기 나누기.', price: '5천원' },
    { name: '서울숲 산책', step: '놀거리', moods: ['활동적', '저예산', '감성'], desc: '꽃사슴 구경하고 잔디밭에서 쉬기.', price: '무료' },
    { name: '팝업스토어 구경', step: '놀거리', moods: ['실내', '저예산'], desc: '주말마다 바뀌는 성수동 팝업 투어.', price: '무료' },
    { name: '원데이 향수 공방', step: '놀거리', moods: ['실내', '감성'], desc: '서로에게 어울리는 향을 만들어 선물하기.', price: '4만원' },
    { name: '수제버거 & 맥주', step: '식사', moods: ['활동적', '저예산'], desc: '두툼한 패티와 크래프트 맥주.', price: '2만원' },
    { name: '오마카세 비스트로', step: '식사', moods: ['감성', '실내'], desc: '기념일에 어울리는 코스 요리.', price: '6만원' },
    { name: '서울숲 야경 & 뚝섬 한강', step: '밤', moods: ['감성', '저예산', '활동적'], desc: '한강 바람 맞으며 걷기.', price: '무료' },
    { name: '루프탑 와인바', step: '밤', moods: ['감성', '실내'], desc: '성수 야경 보며 와인 한 잔.', price: '3만원' },
  ],
  '홍대·연남': [
    { name: '연남동 디저트 카페', step: '카페', moods: ['감성', '실내'], desc: '예쁜 케이크로 유명한 골목 카페.', price: '1만원' },
    { name: '경의선숲길 테이크아웃', step: '카페', moods: ['저예산', '활동적'], desc: '커피 들고 숲길 걷기.', price: '4천원' },
    { name: '경의선숲길 산책', step: '놀거리', moods: ['활동적', '저예산', '감성'], desc: '연남동부터 공덕까지 이어지는 산책로.', price: '무료' },
    { name: '코인노래방 & 오락실', step: '놀거리', moods: ['실내', '저예산', '활동적'], desc: '부담 없이 신나게 놀기.', price: '1만원' },
    { name: '인생네컷 & 소품샵 투어', step: '놀거리', moods: ['감성', '저예산'], desc: '커플 사진 남기고 소품샵 구경.', price: '5천원' },
    { name: '연남동 파스타 비스트로', step: '식사', moods: ['감성', '실내'], desc: '분위기 좋은 작은 이탈리안.', price: '3만원' },
    { name: '홍대 닭갈비', step: '식사', moods: ['저예산', '활동적'], desc: '철판 닭갈비에 볶음밥 필수.', price: '1.5만원' },
    { name: '홍대 버스킹 구경', step: '밤', moods: ['활동적', '저예산'], desc: '걷고싶은거리 버스킹 공연.', price: '무료' },
    { name: '연남동 칵테일바', step: '밤', moods: ['감성', '실내'], desc: '조용한 바에서 시그니처 칵테일.', price: '2.5만원' },
  ],
  '강남': [
    { name: '신사동 가로수길 카페', step: '카페', moods: ['감성'], desc: '가로수길 걷다 쉬어가기.', price: '7천원' },
    { name: '별마당 도서관', step: '놀거리', moods: ['실내', '저예산', '감성'], desc: '코엑스 대형 도서관에서 사진 찍기.', price: '무료' },
    { name: '코엑스 아쿠아리움', step: '놀거리', moods: ['실내'], desc: '비 오는 날 추천 데이트.', price: '3.3만원' },
    { name: '실내 클라이밍', step: '놀거리', moods: ['활동적', '실내'], desc: '같이 땀 흘리며 도전하기.', price: '2.5만원' },
    { name: '압구정 스테이크 하우스', step: '식사', moods: ['감성', '실내'], desc: '기념일 저녁으로 추천.', price: '7만원' },
    { name: '강남역 이자카야', step: '식사', moods: ['저예산', '실내'], desc: '꼬치와 하이볼.', price: '2.5만원' },
    { name: '봉은사 야간 산책', step: '밤', moods: ['감성', '저예산'], desc: '도심 속 조용한 절 산책.', price: '무료' },
    { name: '방탈출 카페', step: '밤', moods: ['활동적', '실내'], desc: '둘이 협동해서 탈출하기.', price: '2.5만원' },
  ],
  '종로·익선': [
    { name: '익선동 한옥 카페', step: '카페', moods: ['감성', '실내'], desc: '한옥 마당이 있는 카페.', price: '8천원' },
    { name: '경복궁 한복 산책', step: '놀거리', moods: ['감성', '활동적'], desc: '한복 입으면 입장 무료.', price: '2만원(대여)' },
    { name: '북촌 한옥마을 걷기', step: '놀거리', moods: ['활동적', '저예산', '감성'], desc: '골목골목 사진 명소.', price: '무료' },
    { name: '국립현대미술관', step: '놀거리', moods: ['실내', '감성', '저예산'], desc: '전시 보고 이야기 나누기.', price: '무료~5천원' },
    { name: '광장시장 먹거리', step: '식사', moods: ['저예산', '활동적'], desc: '빈대떡, 육회, 마약김밥.', price: '1.5만원' },
    { name: '익선동 퓨전 한식', step: '식사', moods: ['감성', '실내'], desc: '한옥에서 즐기는 모던 한식.', price: '3만원' },
    { name: '청계천 야경', step: '밤', moods: ['감성', '저예산'], desc: '물소리 들으며 산책.', price: '무료' },
    { name: '익선동 와인바', step: '밤', moods: ['감성', '실내'], desc: '한옥 감성 와인바.', price: '3만원' },
  ],
  '잠실': [
    { name: '석촌호수 뷰 카페', step: '카페', moods: ['감성'], desc: '호수 보이는 창가 자리.', price: '8천원' },
    { name: '석촌호수 산책', step: '놀거리', moods: ['활동적', '저예산', '감성'], desc: '봄엔 벚꽃, 가을엔 단풍.', price: '무료' },
    { name: '롯데월드', step: '놀거리', moods: ['활동적', '실내'], desc: '하루 종일 신나는 데이트.', price: '6만원' },
    { name: '볼링장', step: '놀거리', moods: ['활동적', '실내', '저예산'], desc: '진 사람이 저녁 사기.', price: '1.2만원' },
    { name: '송리단길 브런치', step: '식사', moods: ['감성'], desc: '송리단길 감성 레스토랑.', price: '3만원' },
    { name: '잠실 곱창', step: '식사', moods: ['저예산', '활동적'], desc: '소주 한 잔과 곱창.', price: '2.5만원' },
    { name: '서울스카이 전망대', step: '밤', moods: ['감성', '실내'], desc: '123층에서 보는 서울 야경.', price: '3.1만원' },
    { name: '잠실한강공원 피크닉', step: '밤', moods: ['저예산', '감성'], desc: '돗자리 펴고 치맥.', price: '1.5만원' },
  ],
  '한남·이태원': [
    { name: '한남동 갤러리 카페', step: '카페', moods: ['감성', '실내'], desc: '전시와 커피를 함께.', price: '9천원' },
    { name: '리움미술관', step: '놀거리', moods: ['실내', '감성'], desc: '건축도 볼거리인 미술관.', price: '무료~2만원' },
    { name: '이태원 빈티지샵 투어', step: '놀거리', moods: ['활동적', '저예산'], desc: '서로 옷 골라주기.', price: '무료' },
    { name: '이태원 세계음식', step: '식사', moods: ['활동적', '저예산'], desc: '멕시칸, 터키 등 이국 음식 도전.', price: '2만원' },
    { name: '한남동 다이닝', step: '식사', moods: ['감성', '실내'], desc: '특별한 날 파인다이닝.', price: '8만원' },
    { name: '남산 서울타워 야경', step: '밤', moods: ['감성', '활동적'], desc: '사랑의 자물쇠 걸기.', price: '무료~2.6만원' },
    { name: '경리단길 펍', step: '밤', moods: ['저예산', '실내'], desc: '수제맥주 한 잔.', price: '2만원' },
  ],
};

export const RESTAURANTS: Restaurant[] = [
  { id: 'r1', name: '성수 수제버거', region: '성수', food: '양식', desc: '육즙 가득 패티, 감자튀김 맛집', price: '1.5만원', tags: ['캐주얼', '웨이팅'] },
  { id: 'r2', name: '성수 오마카세 비스트로', region: '성수', food: '일식', desc: '기념일 코스 추천', price: '6만원', tags: ['기념일', '예약필수'] },
  { id: 'r3', name: '성수 베이커리 카페', region: '성수', food: '디저트', desc: '소금빵과 크루아상', price: '1만원', tags: ['사진맛집'] },
  { id: 'r4', name: '연남 파스타 비스트로', region: '홍대·연남', food: '양식', desc: '트러플 크림파스타가 시그니처', price: '3만원', tags: ['분위기', '소개팅'] },
  { id: 'r5', name: '연남 대만 가정식', region: '홍대·연남', food: '아시안', desc: '우육면과 루로우판', price: '1.5만원', tags: ['가성비'] },
  { id: 'r6', name: '홍대 철판 닭갈비', region: '홍대·연남', food: '한식', desc: '치즈 추가 + 볶음밥 필수', price: '1.5만원', tags: ['가성비', '캐주얼'] },
  { id: 'r7', name: '연남 딤섬 하우스', region: '홍대·연남', food: '중식', desc: '샤오롱바오와 새우 하가우', price: '2.5만원', tags: ['분위기'] },
  { id: 'r8', name: '압구정 스테이크 하우스', region: '강남', food: '양식', desc: '드라이에이징 스테이크', price: '7만원', tags: ['기념일', '예약필수'] },
  { id: 'r9', name: '신사 스시 오마카세', region: '강남', food: '일식', desc: '런치 코스가 가성비 좋아요', price: '5만원', tags: ['기념일'] },
  { id: 'r10', name: '강남 이자카야', region: '강남', food: '일식', desc: '꼬치와 하이볼', price: '2.5만원', tags: ['술', '캐주얼'] },
  { id: 'r11', name: '익선동 한옥 다이닝', region: '종로·익선', food: '한식', desc: '한옥에서 먹는 모던 한식 코스', price: '3만원', tags: ['분위기', '사진맛집'] },
  { id: 'r12', name: '광장시장 빈대떡', region: '종로·익선', food: '한식', desc: '녹두빈대떡과 막걸리', price: '1만원', tags: ['가성비', '노포'] },
  { id: 'r13', name: '익선동 디저트 찻집', region: '종로·익선', food: '디저트', desc: '전통 다과와 수제 차', price: '1.2만원', tags: ['분위기'] },
  { id: 'r14', name: '송리단길 브런치', region: '잠실', food: '양식', desc: '에그베네딕트와 리코타 샐러드', price: '3만원', tags: ['브런치', '사진맛집'] },
  { id: 'r15', name: '잠실 곱창', region: '잠실', food: '한식', desc: '불향 가득 소곱창', price: '2.5만원', tags: ['술', '캐주얼'] },
  { id: 'r16', name: '송리단길 베트남 쌀국수', region: '잠실', food: '아시안', desc: '진한 육수 쌀국수와 반쎄오', price: '1.5만원', tags: ['가성비'] },
  { id: 'r17', name: '한남동 파인다이닝', region: '한남·이태원', food: '양식', desc: '특별한 날을 위한 코스', price: '8만원', tags: ['기념일', '예약필수'] },
  { id: 'r18', name: '이태원 타코', region: '한남·이태원', food: '양식', desc: '정통 멕시칸 타코', price: '2만원', tags: ['캐주얼'] },
  { id: 'r19', name: '한남동 중식 비스트로', region: '한남·이태원', food: '중식', desc: '모던한 분위기의 중식', price: '4만원', tags: ['분위기'] },
];

function pick<T>(arr: T[]): T | undefined {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function makeCourse(region: string, mood: Mood | null): Spot[] {
  const spots = SPOTS[region] ?? [];
  const course: Spot[] = [];
  for (const step of STEPS) {
    const ofStep = spots.filter((s) => s.step === step);
    const matching = mood ? ofStep.filter((s) => s.moods.includes(mood)) : ofStep;
    const chosen = pick(matching.length ? matching : ofStep);
    if (chosen) course.push(chosen);
  }
  return course;
}
