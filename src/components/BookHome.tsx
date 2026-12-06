'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Camera, Map, MapPin, Pencil, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { milestoneSeason, type MilestoneBadge } from '@/lib/pets';
import type { PetCard, PetDexState } from '@/types/pet';
import type { Sheet } from './ActionSheet';
import { CommunityMap } from './CommunityMap';
import { EnamelBadge } from './EnamelBadge';
import { PetSilhouette, Photo } from './PetVisuals';
import { DEFAULT_AVATAR_ID, UserAvatar } from './UserAvatar';

const filters = [
  { id: 'all', label: '全部' }, { id: 'stray', label: '社区毛孩' },
  { id: 'neighbor', label: '邻居宠' }, { id: 'lost', label: '走失急寻' },
] as const;
export type BookFilter = (typeof filters)[number]['id'];
export type BookView = 'book' | 'map';
export type BookHighlight = { id: string; previousProgress: string };

export function matchesBookFilter(pet: PetCard, filter: BookFilter) {
  return filter === 'all' || pet.category === filter;
}

function sharedCareHint(pets: PetCard[]) {
  for (const pet of pets) {
    const selfLog = pet.logs.find((log) => log.isCurrentUser && (log.type === 'water' || log.type === 'feed'));
    const neighborLog = pet.logs.find((log) => !log.isCurrentUser && (log.type === 'water' || log.type === 'feed'));
    if (selfLog && neighborLog) {
      const selfVerb = selfLog.type === 'water' ? '换过水' : '添过粮';
      const neighborVerb = neighborLog.type === 'water' ? '换过水' : '添过粮';
      return `你给${pet.name}${selfVerb} · ${neighborLog.userName}给它${neighborVerb}`;
    }
  }
  return '记录街角相遇，让擦肩变成邻里连接';
}

export function BookHome({ state, badges, newBadges, onDismissToast, view, onView, filter, onFilter, highlight, onSelect,
  onCapture, onRename, onReset, mapPetId, onMapSelect, onMapClear, onMapDetail, onSheet }: {
  state: PetDexState;
  badges: MilestoneBadge[];
  newBadges: MilestoneBadge[];
  onDismissToast: () => void;
  view: BookView;
  onView: (view: BookView) => void;
  filter: BookFilter;
  onFilter: (filter: BookFilter) => void;
  highlight: BookHighlight | null;
  onSelect: (pet: PetCard) => void;
  onCapture: () => void;
  onRename: () => void;
  onReset: () => void;
  mapPetId: string | null;
  onMapSelect: (pet: PetCard, showClue?: boolean) => void;
  onMapClear: () => void;
  onMapDetail: (pet: PetCard) => void;
  onSheet: (sheet: Sheet) => void;
}) {
  const target = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  const equippedBadge = badges.find((badge) => badge.id === state.equippedBadgeId);
  const avatarId = state.avatarId ?? DEFAULT_AVATAR_ID;
  const showBadges = () => onSheet({ type: 'badges' });
  const unlocked = state.pets.filter((pet) => pet.unlocked).length;
  const counts = { all: state.pets.length, stray: 0, neighbor: 0, lost: 0 };
  state.pets.forEach((pet) => counts[pet.category]++);
  const visible = state.pets.filter((pet) => matchesBookFilter(pet, filter));
  const progress = `${unlocked / state.pets.length * 100}%`;
  const progressLabel = <span>已相遇 <strong>{unlocked}</strong> / {state.pets.length}</span>;
  const avatar = <button type="button" className={`cover-avatar-button${view === 'map' ? ' compact-avatar-button' : ''}${equippedBadge ? ' has-badge' : ''}`}
    onClick={onRename} aria-label={`我的碰爪名片，当前昵称 ${state.userName}`}>
    <UserAvatar id={avatarId} />
    {equippedBadge ? <span className="avatar-badge-pin" aria-hidden="true">
      <EnamelBadge id={equippedBadge.id} earned />
    </span> : view === 'book' && <span className="avatar-edit-dot" aria-hidden="true"><Pencil size={11} /></span>}
  </button>;
  const identity = <div className="book-identity">
    {view === 'map' && avatar}
    <button className="nickname" onClick={onRename} aria-label={`编辑昵称，当前为 ${state.userName}`}>
      <span>{state.userName}</span><Pencil size={12} />
    </button>
    {equippedBadge && <button className="badge-title-pill" onClick={showBadges} aria-label={`已佩戴 ${equippedBadge.badgeLabel}，查看徽章`}>
      <EnamelBadge id={equippedBadge.id} earned />{equippedBadge.title}
    </button>}
  </div>;
  const meter = <div className="meter cover-meter" role="progressbar" aria-label="图鉴收集进度"
    aria-valuemin={0} aria-valuemax={state.pets.length} aria-valuenow={unlocked}>
    <motion.span initial={{ width: view === 'book' && highlight && !reducedMotion ? highlight.previousProgress : progress }}
      animate={{ width: progress }} transition={{ duration: reducedMotion ? 0 : 0.65 }} />
  </div>;

  useEffect(() => {
    if (highlight && target.current) {
      target.current.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'instant' : 'smooth' });
    }
  }, [highlight, view, reducedMotion]);

  return (
    <main className={`book${view === 'map' ? ' book-map' : ''}`}>
      <header className="community-bar">
        <span className="community"><MapPin size={15} />{state.communityName}</span>
        <span className="local-pill" title="演示数据 · 仅保存于本机">演示·本地</span>
        <button className="icon-button reset-button" onClick={onReset} aria-label="重置演示数据" title="重置演示数据"><RotateCcw size={16} /></button>
      </header>

      {view === 'book' ? <><section className="book-cover">
        <div className="brand-row">
          <div className="cover-copy">
            <p className="wordmark">PETDEX · <span>街区毛孩相遇图鉴</span></p>
            <h1>碰爪</h1>
            <p className="cover-subtitle">记录每一次街角相遇，让擦肩变成邻里连接</p>
          </div>
          {avatar}
        </div>
        <div className="progress-label">{progressLabel}{identity}</div>
        {meter}
      </section>

      <section className="badge-strip" aria-labelledby="badge-season">
        <h2 id="badge-season">{milestoneSeason}</h2>
        <div className="badge-row">
          {badges.map((badge) => <button key={badge.id}
            className={`badge-slot${newBadges.some(({ id }) => id === badge.id) ? ' badge-slot-fresh' : ''}`} type="button"
            aria-label={`${badge.badgeLabel}，${badge.progressText}，查看徽章`} onClick={showBadges}>
            <EnamelBadge id={badge.id} earned={badge.earned} progress={badge.progress / badge.target} />
            <strong>{badge.title}</strong>
            <small>{badge.earned ? badge.id === state.equippedBadgeId ? '已佩戴' : '已点亮' : badge.shortProgress}</small>
          </button>)}
        </div>
      </section></> : <>
        <div className="map-brand-strip">
          <span className="map-brand-mark"><strong>碰爪</strong><small>PetDex</small></span>
          <span className="map-brand-note">{sharedCareHint(state.pets)}</span>
        </div>
        <div className="compact-progress">{progressLabel}{meter}{identity}</div>
      </>}

      <nav className="segmented book-views" aria-label="图鉴视图">
        <button aria-pressed={view === 'map'} onClick={() => onView('map')}><Map size={16} />街区地图</button>
        <button aria-pressed={view === 'book'} onClick={() => onView('book')}><BookOpen size={16} />图鉴册</button>
      </nav>

      <nav className="filters" aria-label="筛选图鉴">
        {filters.map(({ id, label }) => (
          <button key={id} className={`filter${filter === id ? ' active' : ''}${id === 'lost' ? ' lost-filter' : ''}`}
            aria-pressed={filter === id} onClick={() => onFilter(id)}>
            {label}{id !== 'lost' || counts.lost > 0 ? <span>{counts[id]}</span> : null}
          </button>
        ))}
      </nav>

      {view === 'map' ? <CommunityMap pets={visible} roster={state.pets} selectedId={mapPetId} onSelect={onMapSelect}
        onClear={onMapClear} onDetail={onMapDetail} onSheet={onSheet} /> : visible.length ? (
        <div className="pet-grid">
          {visible.map((pet) => (
            <button key={pet.id} ref={highlight?.id === pet.id ? target : undefined}
              className={`pet-tile tile-${pet.category} tile-${pet.rarity.toLowerCase()}${pet.unlocked ? '' : ' locked'}${highlight?.id === pet.id ? ' fresh-tile' : ''}`}
              aria-label={`${pet.dexNumber} ${pet.unlocked ? pet.name : '待相遇，查看寻宝线索'}${pet.category === 'lost' ? '，走失' : ''}`}
              onClick={() => onSelect(pet)}>
              <div className="tile-picture">
                <div className="tile-medallion">
                  {pet.unlocked ? <Photo src={pet.imageUrl} alt="" sizes="100px" /> :
                    <div className="tile-shadow"><PetSilhouette species={pet.species} /><span>???</span></div>}
                </div>
                <span className="dex-tag">{pet.dexNumber}</span>
                {pet.category === 'lost' && pet.unlocked && <span className="lost-tag">走失</span>}
              </div>
              <span className="tile-name">{pet.unlocked ? pet.name : '待相遇'}</span>
            </button>
          ))}
        </div>
      ) : <p className="empty-state">这里还没有毛孩档案。</p>}

      {newBadges.length > 0 && <aside className="badge-toast">
        <EnamelBadge id={newBadges[newBadges.length - 1].id} earned />
        <div role="status" className="badge-toast-message">
          <strong>点亮限量标签：</strong>
          <p>{newBadges.map((badge) => badge.badgeLabel).join('、')}</p>
        </div>
        <button className="badge-toast-link" onClick={showBadges}>查看徽章</button>
        <button className="icon-button badge-toast-close" onClick={onDismissToast} aria-label="关闭徽章提示"><X size={17} /></button>
      </aside>}

      <div className="fixed-bar book-actions">
        <button className="button primary capture-fab" onClick={onCapture}><Camera size={21} />拍下这次相遇</button>
      </div>
    </main>
  );
}
