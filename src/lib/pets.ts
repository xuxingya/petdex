import { getPlace, getPublicPlace } from '@/data/places';
import type { EncounterLog, MilestoneBadgeId, PetCard, PetSpecies, RosterSummary } from '@/types/pet';

export const foodLabels: Record<PetSpecies, string> = { cat: '猫粮', dog: '狗粮', other: '食物' };
export const walkRoleLabels = {
  with_pet: '带自家毛孩组队',
  pet_lover: '没养宠，想蹭遛散步',
};

export function lostProfileFor(pet: PetCard) {
  if (!pet.lostProfile) throw new Error(`${pet.dexNumber} 缺少走失档案。`);
  return pet.lostProfile;
}

export function clueFor(pet: PetCard) {
  if (!pet.clue) throw new Error(`${pet.dexNumber} 缺少寻宝线索。`);
  return pet.clue;
}

export function petMapPlace(pet: PetCard) {
  if (!pet.unlocked) return getPublicPlace(clueFor(pet).placeId);
  if (pet.category === 'lost') return getPlace(lostProfileFor(pet).lastSeenPlaceId);
  if (pet.mapLocation === null) return null;
  const base = getPlace(pet.mapLocation.placeId);
  if (!pet.mapLocation.point && !pet.mapLocation.customLabel) return base;
  return {
    ...base,
    x: pet.mapLocation.point?.x ?? base.x,
    y: pet.mapLocation.point?.y ?? base.y,
    name: pet.mapLocation.customLabel || base.name,
    label: pet.mapLocation.customLabel || base.label,
  };
}

export const mapLocationLabels = {
  'roaming-area': '常相遇片区', 'home-area': '居住片区', encounter: '首次相遇地点',
};

export function neighborConnection(pet: PetCard) {
  const profile = pet.neighborProfile;
  if (pet.species !== 'dog' || !profile) return null;
  return `因 ${profile.sharedPetDexNumber} ${profile.sharedPetName} 相识的同小区邻居`;
}

export function encounterDate(timestamp: string) {
  return new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit' }).format(new Date(timestamp)).replace('/', '.');
}

export function relativeTime(timestamp: string, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(timestamp)) / 60_000));
  if (minutes === 0) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`;
  return `${Math.floor(minutes / 1440)} 天前`;
}

export function withinTwoHours(timestamp?: string, now = Date.now()) {
  return Boolean(timestamp && now - Date.parse(timestamp) < 2 * 60 * 60_000);
}

export function bond(count: number) {
  if (count >= 6) return 'Lv.4 灵魂毛友';
  if (count >= 4) return 'Lv.3 饭搭子';
  if (count >= 2) return 'Lv.2 摸头之交';
  if (count === 1) return 'Lv.1 路过之交';
  return '待初次相遇';
}

export function nextDexNumber(pets: PetCard[]) {
  return `#${String(Math.max(0, ...pets.map((pet) => Number(pet.dexNumber.slice(1)))) + 1).padStart(3, '0')}`;
}

export function rosterSummaries(pets: PetCard[]): RosterSummary[] {
  return pets.map(({ id, name, breed, coatFeatures, referenceImagePath, imageUrl }) => ({
    id, name, breed, coatFeatures,
    ...(referenceImagePath ? { referenceImagePath } : { inlineThumbnailBase64: imageUrl }),
  }));
}

export function addLog(
  pet: PetCard,
  userName: string,
  entry: Omit<EncounterLog, 'id' | 'userName' | 'isCurrentUser'>,
): PetCard {
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, '0')).join('');
  const log: EncounterLog = { ...entry, id, userName, isCurrentUser: true };
  return { ...pet, logs: [log, ...pet.logs] };
}

export const milestoneSeason = '阳光花园 · 本季收集限定章';

interface BadgeDefinition {
  id: MilestoneBadgeId;
  title: string;
  badgeLabel: string;
  goal: { count: number; remaining: (count: number) => string } | { cats: number; dogs: number };
}

const badgeDefinitions: readonly BadgeDefinition[] = [
  {
    id: 'first-five', title: '初遇碰爪', badgeLabel: '初遇碰爪 · 街区新手章',
    goal: { count: 3, remaining: (count) => `再遇 ${count} 只点亮` },
  },
  {
    id: 'cat-dog-duo', title: '猫狗双全', badgeLabel: '猫狗双全 · 街区达人',
    goal: { cats: 3, dogs: 2 },
  },
  {
    id: 'all-eight', title: '全图鉴金章', badgeLabel: '阳光花园 · 全图鉴金章',
    goal: { count: 8, remaining: (count) => `还差 ${count} 只解锁` },
  },
];

export interface MilestoneBadge {
  id: MilestoneBadgeId;
  title: string;
  badgeLabel: string;
  earned: boolean;
  goalText: string;
  progressText: string;
  shortProgress: string;
  progress: number;
  target: number;
}

export function milestoneBadges(pets: PetCard[]): MilestoneBadge[] {
  const unlocked = pets.filter((pet) => pet.unlocked);
  const unlockedCats = unlocked.filter((pet) => pet.species === 'cat').length;
  const unlockedDogs = unlocked.filter((pet) => pet.species === 'dog').length;

  return badgeDefinitions.map(({ goal, ...badge }) => {
    if ('count' in goal) {
      const progress = Math.min(unlocked.length, goal.count);
      const earned = progress === goal.count;
      const shortProgress = `${progress}/${goal.count}`;
      return {
        ...badge, earned, progress, target: goal.count, shortProgress,
        goalText: `相遇 ${goal.count} 只毛孩`,
        progressText: earned ? `已遇 ${unlocked.length} 只 · 已点亮`
          : `${shortProgress} · ${goal.remaining(goal.count - progress)}`,
      };
    }

    const cats = Math.min(unlockedCats, goal.cats);
    const dogs = Math.min(unlockedDogs, goal.dogs);
    const earned = cats === goal.cats && dogs === goal.dogs;
    const missing = [
      cats < goal.cats && `${goal.cats - cats} 只猫`,
      dogs < goal.dogs && `${goal.dogs - dogs} 只狗`,
    ].filter(Boolean).join('、');
    return {
      ...badge, earned, progress: cats + dogs, target: goal.cats + goal.dogs,
      goalText: `相遇 ${goal.cats} 只猫和 ${goal.dogs} 只狗`,
      shortProgress: `${cats}/${goal.cats} 猫 · ${dogs}/${goal.dogs} 狗`,
      progressText: `已遇 ${unlockedCats}猫${unlockedDogs}狗 · ${earned ? '已点亮' : `再遇 ${missing}点亮`}`,
    };
  });
}
