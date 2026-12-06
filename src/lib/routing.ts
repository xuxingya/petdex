import type { GeneratedCard, IdentifyResponse, PetCard } from '@/types/pet';

interface Candidate {
  pet: PetCard;
  matchReasons: string[];
  fallbackDraft: GeneratedCard;
}

export type ScanOutcome =
  | { type: 'rejected'; reason: string }
  | (Candidate & { type: 'lost' | 'unlock_silhouette' | 'existing' | 'confirm_candidate' })
  | { type: 'new'; draft: GeneratedCard };

export function confirmCandidate(candidate: Candidate): ScanOutcome {
  const { pet, matchReasons, fallbackDraft } = candidate;
  const type = pet.category === 'lost' ? 'lost' : pet.unlocked ? 'existing' : 'unlock_silhouette';
  return { type, pet, matchReasons, fallbackDraft };
}

export function routeIdentification(result: IdentifyResponse, pets: PetCard[]): ScanOutcome {
  if (!result.isPet) {
    return { type: 'rejected', reason: result.rejectReason };
  }
  const pet = pets.find((entry) => entry.id === result.candidatePetId);
  if (pet) {
    const candidate = { pet, matchReasons: result.matchReasons, fallbackDraft: result.generatedCard };
    if (result.confidence >= 0.85 && result.matchReasons.length >= 2 && !result.hasConflict) {
      return confirmCandidate(candidate);
    }
    if (result.confidence >= 0.55) {
      if (pet.category === 'lost') return { type: 'lost', ...candidate };
      return { type: 'confirm_candidate', ...candidate };
    }
  }
  return { type: 'new', draft: result.generatedCard };
}
