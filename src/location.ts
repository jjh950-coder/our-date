import * as Location from 'expo-location';
import { Coord } from './kakao';

export async function getMyCoord(): Promise<Coord> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('위치 권한을 허용해 주세요. (설정 → 애플리케이션 → 우리 데이트 → 권한)');
  const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
  const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  return { x: pos.coords.longitude, y: pos.coords.latitude };
}
