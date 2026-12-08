import { searchPlaces } from './kakao';
import { DateRecord, Pin } from './storage';

// "카페 → 서울숲 → 식당 (주소)" 같은 글자에서 장소 이름 뽑기
export function placeNames(r: DateRecord): string[] {
  const src = r.places.trim() || r.title.trim();
  return src
    .split(/→|->|,|\n|·|\//)
    .map((x) => x.replace(/\([^)]*\)/g, '').trim())
    .filter((x) => x.length >= 2 && x.length <= 40)
    .slice(0, 5);
}

// 위치가 없는 기록의 장소를 카카오 검색으로 찾아 핀 만들기
export async function geocodeRecord(key: string, r: DateRecord): Promise<Pin[]> {
  const pins: Pin[] = [];
  for (const name of placeNames(r)) {
    const region = r.region.replace('📍', '').trim();
    const queries = region && !name.includes(region) ? [`${region} ${name}`, name] : [name];
    for (const q of queries) {
      // 키 오류·인터넷 오류는 그대로 올려보내서, 나중에 다시 시도하게 함
      const res = await searchPlaces(key, q, '', { size: 1 });
      const p = res.places[0];
      if (p) {
        pins.push({ name: p.place_name, x: parseFloat(p.x), y: parseFloat(p.y), address: p.road_address_name || p.address_name });
        break;
      }
    }
  }
  return pins;
}
