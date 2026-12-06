'use client';

import { PawPrint } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ActionSheet, ResetSheet, type CareAction, type Sheet } from '@/components/ActionSheet';
import { BookHome, matchesBookFilter, type BookFilter, type BookHighlight, type BookView } from '@/components/BookHome';
import { CaptureScanner, type CaptureInput, type Reveal } from '@/components/CaptureScanner';
import { PetDetail } from '@/components/PetDetail';
import { getPlace, getPublicPlace } from '@/data/places';
import { addLog, clueFor, encounterDate, foodLabels, lostProfileFor, milestoneBadges, nextDexNumber, petMapPlace, walkRoleLabels, type MilestoneBadge } from '@/lib/pets';
import { stopAllSfx, unlockAudio } from '@/lib/sfx';
import { stopSpeech } from '@/lib/speech';
import { loadState, resetState, saveState } from '@/lib/storage';
import type { CapturePhoto, PetCard, PetDexState } from '@/types/pet';

type Screen = { type: 'book' } | { type: 'detail'; id: string }
  | { type: 'capture'; capture: CaptureInput; returnToDetailId?: string };

export default function PetDex() {
  const [state, setState] = useState<PetDexState | null>(null);
  const [screen, setScreen] = useState<Screen>({ type: 'book' });
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<BookFilter>('all');
  const [view, setView] = useState<BookView>('map');
  const [mapPetId, setMapPetId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<BookHighlight | null>(null);
  const [newBadges, setNewBadges] = useState<MilestoneBadge[]>([]);
  const [bootError, setBootError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    try {
      setState(loadState());
    } catch (failure) {
      setBootError(failure instanceof SyntaxError ? '本地图鉴数据格式有误，请重置演示数据。'
        : failure instanceof Error ? failure.message : '本地图鉴读取失败。');
    }
  }, []);

  function openSheet(next: Sheet) {
    setError(null);
    setSheet(next);
  }

  function closeSheet() {
    setError(null);
    setSheet(null);
  }

  const returnToBook = useCallback(() => {
    stopSpeech();
    stopAllSfx();
    setError(null);
    setScreen({ type: 'book' });
    window.scrollTo(0, 0);
  }, []);

  function showDetail(id: string) {
    stopSpeech();
    stopAllSfx();
    setHighlight(null);
    setError(null);
    setScreen({ type: 'detail', id });
    window.scrollTo(0, 0);
  }

  function reset() {
    try {
      setState(resetState());
      setBootError(null);
      setHighlight(null);
      setNewBadges([]);
      setFilter('all');
      setView('map');
      setMapPetId(null);
      returnToBook();
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '重置演示数据失败。');
      return false;
    }
  }

  if (!state) {
    return <div className="app-shell boot">
      <PawPrint size={34} /><h1>碰爪 · PetDex</h1>
      {bootError ? <><p className="inline-error" role="alert">{bootError}</p>
        <button className="button secondary" onClick={() => openSheet({ type: 'reset' })}>重置演示数据</button></> :
        !sheet && <p role="status">正在打开街区地图…</p>}
      {sheet?.type === 'reset' && <ResetSheet error={error} onClose={closeSheet} onReset={reset} />}
    </div>;
  }

  const currentState = state;
  const badges = milestoneBadges(currentState.pets);
  const equippedBadgeId = currentState.equippedBadgeId ?? null;
  const voice = { muted, onMute: (next: boolean) => {
    if (next) {
      stopSpeech();
      stopAllSfx();
    } else unlockAudio();
    setMuted(next);
  } };
  const detail = screen.type === 'detail' ? currentState.pets.find((pet) => pet.id === screen.id) : null;
  if (screen.type === 'detail' && !detail) throw new Error('图鉴档案已不存在。');

  function commit(next: PetDexState) {
    try {
      saveState(next);
      setState(next);
      setError(null);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '本地图鉴保存失败。');
      return false;
    }
  }

  function update(pet: PetCard) {
    return commit({ ...currentState, pets: currentState.pets.map((entry) => entry.id === pet.id ? pet : entry) });
  }

  function selectMapPet(pet: PetCard, showClue = true) {
    if (!matchesBookFilter(pet, filter)) setFilter('all');
    setMapPetId(pet.id);
    if (showClue && !pet.unlocked) openSheet({ type: 'clue', pet });
  }

  function showMap(id: string) {
    const pet = currentState.pets.find((entry) => entry.id === id);
    if (!pet) throw new Error(`图鉴档案已不存在：${id}`);
    closeSheet();
    if (!matchesBookFilter(pet, filter)) setFilter('all');
    setView('map');
    setMapPetId(id);
    returnToBook();
  }

  function pick(source: File | string, hintId?: string) {
    closeSheet();
    stopSpeech();
    if (!muted) unlockAudio();
    setHighlight(null);
    const returnToDetailId = screen.type === 'capture' ? screen.returnToDetailId : detail?.id;
    setScreen({ type: 'capture', returnToDetailId, capture: {
      source, hintId, capturedAt: new Date().toISOString(), pets: currentState.pets, communityName: currentState.communityName,
    } });
    window.scrollTo(0, 0);
  }

  function encounter(pet: PetCard, comment: string, photo: CapturePhoto) {
    const updated = addLog({ ...pet, myEncounterCount: pet.myEncounterCount + 1 }, currentState.userName, {
      type: 'encounter', comment: comment || '再次相遇打卡', timestamp: photo.capturedAt,
      location: petMapPlace(pet)?.name ?? currentState.communityName,
    });
    if (update(updated)) showDetail(pet.id);
  }

  function reveal(result: Reveal, photo: CapturePhoto) {
    const isUnlock = 'pet' in result;
    const label = `${isUnlock ? '首次相遇' : '建档相遇'} · ${currentState.userName} · ${encounterDate(photo.capturedAt)}`;
    const dexNumber = isUnlock ? result.pet.dexNumber : nextDexNumber(currentState.pets);
    const place = isUnlock ? getPublicPlace(clueFor(result.pet).placeId) : getPlace(result.placeId);
    const locationName = isUnlock ? place.name : result.locationName;
    const base: PetCard = isUnlock ? result.pet : {
      ...result.draft, id: dexNumber.slice(1), dexNumber, name: result.name, category: result.category,
      unlocked: true, myEncounterCount: 1, imageUrl: photo.thumbnail, logs: [],
      ...(result.category === 'stray' ? {
        adoptable: true,
        adoptionProfile: {
          neutered: '待社区救助人确认绝育情况',
          friendliness: '新记录社区毛孩，建议多相遇观察熟悉性格',
          healthNote: '领养前请与社区救助人确认体检与驱虫记录。',
          rescuerName: currentState.userName,
          rescuerWechat: 'petdex-demo-community',
          requirements: ['科学喂养', '封窗 / 牵引', '不弃养'],
        },
      } : {}),
      mapLocation: { placeId: place.id, meaning: 'encounter', point: result.point, customLabel: locationName !== place.name ? locationName : undefined },
    };
    const pet = addLog({ ...base, unlocked: true, myEncounterCount: 1, imageUrl: photo.thumbnail, stampLabel: label }, currentState.userName, {
      type: 'encounter', comment: isUnlock ? '第一次遇到它，点亮了图鉴。' : '记录了这张新图鉴卡。',
      timestamp: photo.capturedAt, location: locationName, placeId: place.id, point: isUnlock ? undefined : result.point,
    });
    const pets = isUnlock ? currentState.pets.map((entry) => entry.id === pet.id ? pet : entry) : [...currentState.pets, pet];
    const earnedIds = new Set(badges.filter((badge) => badge.earned).map((badge) => badge.id));
    const newlyEarned = milestoneBadges(pets).filter((badge) => badge.earned && !earnedIds.has(badge.id));
    const highestBadge = newlyEarned.at(-1);
    const outranksEquipped = highestBadge && badges.findIndex(({ id }) => id === highestBadge.id)
      > badges.findIndex(({ id }) => id === equippedBadgeId);
    if (!commit({ ...currentState, pets, equippedBadgeId: outranksEquipped ? highestBadge.id : equippedBadgeId })) return null;
    if (highestBadge) setNewBadges(newlyEarned);
    if (!matchesBookFilter(pet, filter)) setFilter('all');
    setView('book');
    setHighlight({ id: pet.id, previousProgress: `${currentState.pets.filter((entry) => entry.unlocked).length / currentState.pets.length * 100}%` });
    return { id: pet.id, label };
  }

  function handleAction(pet: PetCard, action: CareAction) {
    const timestamp = new Date().toISOString();
    const location = petMapPlace(pet)?.name ?? currentState.communityName;
    const log = (next: PetCard, comment: string) => update(addLog(next, currentState.userName, {
      type: action.type, comment, timestamp, location,
    }));
    switch (action.type) {
      case 'feed': return log({ ...pet, lastFedAt: timestamp }, action.note || `放了一小份${foodLabels[pet.species]}。`);
      case 'water': return log({ ...pet, lastWateredAt: timestamp }, action.note || '帮它换了清水。');
      case 'adoption': return log({ ...pet, adoptionSubmitted: true }, `${action.contact} · ${action.note}`);
      case 'sitting': {
        const care = pet.species === 'dog' ? '代遛 / 代喂' : '代喂';
        const intent = action.mode === 'request' ? `想请邻居${care}` : `愿意帮忙${care}`;
        return log({
          ...pet, sittingIntent: { mode: action.mode, scheduleText: action.schedule, createdAt: timestamp },
        }, [intent, action.schedule, action.note].filter(Boolean).join(' · '));
      }
      case 'walk': {
        const { slotText, role, note } = action;
        return log({ ...pet, walkIntent: { slotText, role, note, createdAt: timestamp } },
          [slotText, walkRoleLabels[role], note].filter(Boolean).join(' · '));
      }
      case 'sighting': {
        const profile = lostProfileFor(pet);
        const place = getPlace(action.placeId);
        const saved = update(addLog({ ...pet, lostProfile: { ...profile, latestSightingReported: true } },
          currentState.userName, {
            type: 'sighting', location: action.locationName, placeId: place.id, point: action.point, observedAt: action.observedAt,
            comment: [action.status, action.note].filter(Boolean).join(' · '),
            timestamp, photo: action.photo?.thumbnail,
          }));
        if (saved && screen.type === 'capture') showDetail(pet.id);
        return saved;
      }
    }
  }

  return <div className={`app-shell${screen.type === 'capture' ? ' capture-shell' : ''}`}>
    {screen.type === 'book' && <BookHome state={currentState} badges={badges} newBadges={newBadges}
      onDismissToast={() => setNewBadges([])} view={view} onView={setView}
      mapPetId={mapPetId} onMapSelect={selectMapPet} onMapClear={() => setMapPetId(null)}
      onMapDetail={(pet) => showDetail(pet.id)} onSheet={openSheet} filter={filter} onFilter={(next) => {
      setFilter(next);
      setHighlight(null);
      const selected = currentState.pets.find((pet) => pet.id === mapPetId);
      if (selected && !matchesBookFilter(selected, next)) setMapPetId(null);
    }} highlight={highlight}
      onSelect={(pet) => pet.unlocked ? showDetail(pet.id) : openSheet({ type: 'clue', pet })}
      onCapture={() => openSheet({ type: 'capture', hintId: view === 'map' ? mapPetId ?? undefined : undefined })} onRename={() => openSheet({ type: 'rename' })}
      onReset={() => openSheet({ type: 'reset' })} />}
    {detail && <PetDetail key={detail.id} pet={detail} communityName={currentState.communityName}
      voice={voice} error={sheet ? null : error} onBack={returnToBook}
      backLabel={view === 'map' ? '街区地图' : '收集册'} onMap={() => showMap(detail.id)}
      onResnap={() => openSheet({ type: 'capture', hintId: detail.id })}
      onSheet={openSheet} onComment={(comment) => update(addLog(detail, currentState.userName, {
        type: 'encounter', comment, commentOnly: true, timestamp: new Date().toISOString(),
        location: petMapPlace(detail)?.name ?? currentState.communityName,
      }))} />}
    {screen.type === 'capture' && <CaptureScanner key={screen.capture.capturedAt} capture={screen.capture}
      voice={voice} error={sheet ? null : error}
      onBack={() => screen.returnToDetailId ? showDetail(screen.returnToDetailId) : returnToBook()}
      onChangePhoto={() => openSheet({ type: 'capture', hintId: screen.capture.hintId })}
      onSighting={(pet, photo) => openSheet({ type: 'sighting', pet, photo, hintId: screen.capture.hintId })}
      onEncounter={encounter} onReveal={reveal} onFinishReveal={returnToBook}
      onDetail={showDetail} onCare={(id) => {
        const target = currentState.pets.find((entry) => entry.id === id);
        if (!target) return;
        showDetail(id);
        openSheet({ type: 'care', pet: target });
      }} onMap={showMap} />}
    {sheet && <ActionSheet key={sheet.type} sheet={sheet} pets={currentState.pets} userName={currentState.userName} avatarId={currentState.avatarId} error={error}
      badges={badges} equippedBadgeId={equippedBadgeId}
      onToggleBadge={(id) => commit({ ...currentState, equippedBadgeId: equippedBadgeId === id ? null : id })}
      onClose={closeSheet} onPick={pick} onClueCapture={(hintId) => openSheet({ type: 'capture', hintId })}
      onAction={handleAction} onMap={(pet) => showMap(pet.id)}
      onRename={(userName, avatarId) => commit({ ...currentState, userName, avatarId })} onReset={reset} />}
  </div>;
}
