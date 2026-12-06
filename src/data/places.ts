import type { CommunityPlace, PlaceId } from '@/types/pet';

export const MAP_SIZE = 400;

export const COMMUNITY_PLACES: readonly CommunityPlace[] = [
  { id: 'hacker-lawn', name: 'AI Hacker House 草坪', label: 'Hacker House 草坪', x: 78, y: 215, radius: 49 },
  { id: 'north-garden', name: '北门花坛', label: '北门花坛', x: 111, y: 76, radius: 44 },
  { id: 'green-door', name: '绿门咖啡馆外', label: '绿门咖啡馆', x: 204, y: 153, radius: 40 },
  { id: 'south-lawn', name: '南门草坪跑道', label: '南门草坪跑道', x: 179, y: 315, radius: 46 },
  { id: 'building-5', name: '5号楼居住片区', label: '5号楼片区', x: 308, y: 211, radius: 47 },
  { id: 'express-station', name: '3号楼快递站', label: '3号楼快递站', x: 300, y: 73, radius: 42 },
  { id: 'garage-entrance', name: '地下车库入口', label: '地下车库入口', x: 324, y: 320, radius: 40 },
];

export function getPlace(placeId: string): CommunityPlace {
  const place = COMMUNITY_PLACES.find((entry) => entry.id === placeId);
  if (!place) throw new Error(`街区地图缺少地标：${placeId}`);
  return place;
}

export function getPublicPlace(placeId: PlaceId): CommunityPlace {
  if (placeId === 'building-5') throw new Error('寻宝线索和遛弯点必须位于公共地标。');
  return getPlace(placeId);
}

export function nearestPlace(x: number, y: number): CommunityPlace {
  let closest = COMMUNITY_PLACES[0];
  let best = Infinity;
  for (const place of COMMUNITY_PLACES) {
    const distance = Math.hypot(place.x - x, place.y - y);
    if (distance < best) {
      best = distance;
      closest = place;
    }
  }
  return closest;
}
