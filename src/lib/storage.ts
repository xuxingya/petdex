import { createInitialState } from '@/data/mockPets';
import { DEFAULT_AVATAR_ID, isUserAvatarId } from '@/components/UserAvatar';
import { milestoneBadges } from '@/lib/pets';
import type { PetDexState } from '@/types/pet';

const STATE_KEY = 'petdex_state_v4';

export function loadState(): PetDexState {
  const raw = window.localStorage.getItem(STATE_KEY);
  if (raw === null) return resetState();
  const state = JSON.parse(raw) as PetDexState | null;
  if (!state || state.version !== 3 || !Array.isArray(state.pets)
    || typeof state.userName !== 'string' || typeof state.communityName !== 'string') {
    throw new Error('本地图鉴数据格式有误，请重置演示数据。');
  }
  const equippedBadgeId = state.equippedBadgeId ?? null;
  if (equippedBadgeId !== null && !milestoneBadges(state.pets).some((badge) => badge.id === equippedBadgeId && badge.earned)) {
    throw new Error('本地图鉴佩戴的限定章无效，请重置演示数据。');
  }
  const avatarId = state.avatarId === undefined ? DEFAULT_AVATAR_ID : state.avatarId;
  if (!isUserAvatarId(avatarId)) {
    throw new Error('本地图鉴头像配置无效，请重置演示数据。');
  }
  return { ...state, avatarId, equippedBadgeId };
}

export function saveState(state: PetDexState) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error('本地存储空间不足，保存失败。');
    }
    throw error;
  }
}

export function resetState(): PetDexState {
  const state = createInitialState();
  saveState(state);
  return state;
}
