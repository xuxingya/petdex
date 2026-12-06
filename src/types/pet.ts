export type PetCategory = 'stray' | 'lost' | 'neighbor';
export type PetSpecies = 'cat' | 'dog' | 'other';
export type PetRarity = 'R' | 'SR' | 'SSR';
export type MilestoneBadgeId = 'first-five' | 'cat-dog-duo' | 'all-eight';
export type UserAvatarId = 'cat-beanie' | 'bucket-hat' | 'glasses-lover' | 'bun-girl' | 'shiba-hood' | 'paw-classic';
export type PlaceId = 'hacker-lawn' | 'north-garden' | 'green-door' | 'south-lawn'
  | 'building-5' | 'express-station' | 'garage-entrance';

export interface CommunityPlace {
  id: PlaceId;
  name: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface MapPoint {
  x: number;
  y: number;
}

export interface PetMapLocation {
  placeId: PlaceId;
  meaning: 'home-area' | 'roaming-area' | 'encounter';
  point?: MapPoint;
  customLabel?: string;
}

export interface PetSkill {
  name: string;
  power: number;
}

export type LogType = 'encounter' | 'feed' | 'water' | 'sighting' | 'adoption' | 'sitting' | 'walk';

export interface EncounterLog {
  id: string;
  userName: string;
  location: string;
  timestamp: string;
  placeId?: PlaceId;
  point?: MapPoint;
  observedAt?: string;
  comment: string;
  type: LogType;
  isCurrentUser?: boolean;
  commentOnly?: boolean;
  photo?: string;
}

export interface GeneratedCard {
  name: string;
  species: PetSpecies;
  breed: string;
  coatFeatures: string;
  rarity: PetRarity;
  rarityTitle: string;
  personalityTags: [string, string, string];
  skills: [PetSkill, PetSkill];
  voiceLine: string;
}

export interface PetCard extends GeneratedCard {
  id: string;
  dexNumber: string;
  category: PetCategory;
  unlocked: boolean;
  mapLocation: PetMapLocation | null;
  walkPlaceIds?: [PlaceId, ...PlaceId[]];
  clue?: { placeId: PlaceId; spot: string; appearanceHint: string; witnessCount: number };
  imageUrl: string;
  referenceImagePath?: string;
  stampLabel?: string;
  myEncounterCount: number;
  lastFedAt?: string;
  lastWateredAt?: string;
  adoptable?: boolean;
  adoptionProfile?: {
    neutered: string;
    friendliness: string;
    healthNote: string;
    rescuerName: string;
    rescuerWechat: string;
    requirements: string[];
    story?: string;
    storyPhoto?: string;
  };
  adoptionSubmitted?: boolean;
  neighborProfile?: {
    ownerName: string;
    building: string;
    sharedPetDexNumber: string;
    sharedPetName: string;
    trustNote: string;
    walkRoutine?: string;
  };
  sittingIntent?: { mode: 'request' | 'offer'; scheduleText: string; createdAt: string };
  walkIntent?: { slotText: string; role: 'with_pet' | 'pet_lover'; note?: string; createdAt: string };
  lostProfile?: {
    ownerName: string;
    lostDays: number;
    lastSeenPlaceId: PlaceId;
    lastSeenAt: string;
    distinctiveMarks: string;
    calmTips: [string, string, string];
    latestSightingReported?: boolean;
  };
  logs: EncounterLog[];
}

export interface PetDexState {
  version: 3;
  communityName: string;
  userName: string;
  avatarId?: UserAvatarId;
  equippedBadgeId?: string | null;
  pets: PetCard[];
}

export interface RosterSummary {
  id: string;
  name: string;
  breed: string;
  coatFeatures: string;
  referenceImagePath?: string;
  inlineThumbnailBase64?: string;
}

export interface IdentifyRequest {
  imageBase64: string;
  targetHintId?: string;
  rosterSummaries: RosterSummary[];
}

export type IdentifyResponse = {
  confidence: number;
  matchReasons: string[];
  hasConflict: boolean;
  generatedCard: GeneratedCard;
} & (
  | { isPet: true; rejectReason: null; candidatePetId: string | null }
  | { isPet: false; rejectReason: string; candidatePetId: null }
);

export interface CapturePhoto {
  imageBase64: string;
  thumbnail: string;
  capturedAt: string;
}
