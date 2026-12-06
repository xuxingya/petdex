'use client';

import { ArrowUpRight, ChevronRight, Droplets, Footprints, HeartHandshake, House, MapPin, Radar, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { COMMUNITY_PLACES, getPlace, getPublicPlace, MAP_SIZE } from '@/data/places';
import { clueFor, foodLabels, lostProfileFor, mapLocationLabels, neighborConnection, petMapPlace, relativeTime, withinTwoHours } from '@/lib/pets';
import type { CommunityPlace, EncounterLog, PetCard } from '@/types/pet';
import type { Sheet } from './ActionSheet';
import { PetSilhouette, Photo, SpeciesTag } from './PetVisuals';

const priority = (pet: PetCard) => pet.category === 'lost' ? 0 : pet.unlocked ? 2 : 1;
const petLabel = (pet: PetCard) => `${pet.dexNumber} ${pet.unlocked ? pet.name : '待相遇线索'}`;
const mapTime = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
});

function useRotation(count: number, intervalMs: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (count < 2) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    function syncTimer() {
      window.clearInterval(timer);
      if (!preference.matches) {
        timer = window.setInterval(() => setIndex((current) => (current + 1) % count), intervalMs);
      }
    }
    syncTimer();
    preference.addEventListener('change', syncTimer);
    return () => {
      window.clearInterval(timer);
      preference.removeEventListener('change', syncTimer);
    };
  }, [count, intervalMs]);
  return count ? index % count : 0;
}

function encounterActivity(pet: PetCard, log: EncounterLog) {
  const actor = pet.unlocked ? log.userName : '邻居';
  const subject = `${pet.dexNumber} ${pet.unlocked ? pet.name : '待相遇毛孩'}`;
  if (log.commentOnly) return `${actor}给 ${subject} 留了弹幕`;
  switch (log.type) {
    case 'encounter': return `${actor}遇见了 ${subject}`;
    case 'feed': return `${actor}给 ${subject} 放了${foodLabels[pet.species]}`;
    case 'water': return `${actor}给 ${subject} 换了清水`;
    case 'sighting': return `${actor}记录了 ${subject} 的目击线索`;
    case 'adoption': return `${actor}登记了 ${subject} 的领养意向`;
    case 'sitting': return `${actor}登记了 ${subject} 的互助意向`;
    case 'walk': return `${actor}登记了 ${subject} 的约遛意向`;
  }
}

function EncounterTicker({ pets, onSelect }: { pets: PetCard[]; onSelect: (pet: PetCard) => void }) {
  const entries = pets.flatMap((pet) => pet.logs.map((log) => {
    const timestamp = Date.parse(log.timestamp);
    if (!Number.isFinite(timestamp)) throw new Error(`${pet.dexNumber} 的相遇记录 ${log.id} 缺少有效时间。`);
    return { pet, log, timestamp };
  })).sort((first, second) => second.timestamp - first.timestamp).slice(0, 4);
  const index = useRotation(entries.length, 3800);
  const entry = entries[index];
  if (!entry) return null;

  const { pet, log } = entry;
  const time = relativeTime(log.timestamp);
  const activity = encounterActivity(pet, log);
  return <button type="button" className="encounter-ticker" onClick={() => onSelect(pet)}
    aria-label={`街区实时相遇动态，${time}，${activity}，在地图上查看`}>
    <span className="ticker-indicator" aria-hidden="true" />
    <span className="ticker-copy" key={`${pet.id}-${log.id}`}>
      <time dateTime={log.timestamp}>{time}</time><span aria-hidden="true">·</span>
      <span className="ticker-activity">{activity}</span>
    </span>
    <ChevronRight size={15} aria-hidden="true" />
  </button>;
}

function markerStatus(pet: PetCard, place: CommunityPlace) {
  if (pet.lastFedAt && withinTwoHours(pet.lastFedAt)) return `${relativeTime(pet.lastFedAt)}有投喂`;
  if (!pet.unlocked) return `待相遇 · ${clueFor(pet).witnessCount} 位目击`;
  if (pet.category === 'lost') return '急寻重逢！';
  if (pet.neighborProfile?.walkRoutine) return `${pet.neighborProfile.walkRoutine} 约遛弯`;
  if (pet.adoptionProfile?.story) return '救助康复 · 正在找家';
  if (pet.personalityTags.includes('爱晒太阳')) return '爱在花坛晒太阳';
  return `${place.label} · ${pet.mapLocation?.meaning === 'encounter' ? '相遇点' : '常相遇'}`;
}

function AmbientBubble({ markers }: { markers: { place: CommunityPlace; pets: PetCard[] }[] }) {
  const index = useRotation(markers.length, 3500);
  const marker = markers[index];
  if (!marker) return null;

  const { place, pets: [pet] } = marker;
  const width = 138;
  const x = Math.min(MAP_SIZE - width - 5, Math.max(5, place.x - width / 2));
  return <g className="ambient-bubble" key={pet.id} aria-hidden="true">
    <g transform={`translate(${x} ${place.y - 47})`}>
      <rect width={width} height="20" rx="10" />
      <path d={`M${place.x - x - 4} 19.5l4 5 4-5`} />
      <text x={width / 2} y="10" textAnchor="middle" dominantBaseline="central">{markerStatus(pet, place)}</text>
    </g>
  </g>;
}

function Tree({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="7" rx="9" ry="4" fill="#788b6226" />
    <path d="M0 6V-5" stroke="#887755" strokeWidth="1.4" />
    <path d="M-7-2Q-11-7-5-9Q-4-15 2-13Q7-14 8-8Q12-5 7-1Q2 1-7-2Z" fill="#acc08d" stroke="#819264" />
    <path d="m-4-7 2-2m4 3 2-2" stroke="#e3e9c9" strokeLinecap="round" />
  </g>;
}

export function MapArtwork() {
  return <g className="map-artwork">
    <defs>
      <pattern id="map-paper-dots" width="11" height="13" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".55" fill="#b49a77" opacity=".25" />
        <circle cx="7" cy="9" r=".35" fill="#b49a77" opacity=".19" />
      </pattern>
      <pattern id="map-roof-lines" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
        <path d="M0 0v6" stroke="#b38b73" strokeWidth="1" opacity=".48" />
      </pattern>
    </defs>
    <rect width={MAP_SIZE} height={MAP_SIZE} fill="#faf6ef" />
    <path d="M20 17Q194 9 378 19L382 364Q180 374 19 364Z" fill="#f2ebdd" stroke="#e5d8c3" strokeDasharray="2 4" />
    <path d="M29 120Q17 64 31 40Q81 16 159 30Q190 44 169 102Q119 115 87 129Z
      M32 162Q58 138 120 157Q148 174 142 239Q111 265 35 261Q20 214 32 162Z
      M72 289Q101 268 165 271Q237 274 251 310Q256 345 228 362L87 355Q58 338 72 289Z
      M260 128Q307 119 370 139L371 256Q336 272 274 247Q247 222 260 128Z"
      fill="#dbe3c7" stroke="#b9c69f" strokeWidth="1.3" />
    <path d="M4 143Q71 143 130 126T239 111Q313 120 397 113M170 4Q168 59 185 100T236 176Q255 205 249 236T267 308Q278 339 256 369
      M5 274Q67 276 130 260T244 251Q312 262 397 273M220 20l36 36 71-8 45 15"
      fill="none" stroke="#ddc9ab" strokeWidth="19" strokeLinecap="round" />
    <path d="M4 143Q71 143 130 126T239 111Q313 120 397 113M170 4Q168 59 185 100T236 176Q255 205 249 236T267 308Q278 339 256 369
      M5 274Q67 276 130 260T244 251Q312 262 397 273M220 20l36 36 71-8 45 15"
      fill="none" stroke="#efe1c8" strokeWidth="16" strokeLinecap="round" />
    <rect width={MAP_SIZE} height={MAP_SIZE} fill="url(#map-paper-dots)" />
    <path d="M37 60Q81 26 140 48Q161 64 137 95Q75 115 42 89Z" fill="#ebdfbc" stroke="#a7ae81" strokeWidth="1.4" />
    <path d="M44 64Q91 36 135 54M47 84Q80 99 131 83" fill="none" stroke="#c99586" strokeWidth="4" strokeDasharray="1 7" strokeLinecap="round" />
    <path d="M41 209Q52 180 114 181M45 237Q90 258 130 222M276 241q41 14 82 3" fill="none" stroke="#bdc9a3" strokeWidth="3" strokeLinecap="round" />
    <path d="M95 317Q100 288 152 288L205 291Q233 294 237 315Q230 341 187 342L130 337Q99 335 95 317Z"
      fill="#e4e9d2" stroke="#c1a082" strokeWidth="6" />
    <path d="M95 317Q100 288 152 288L205 291Q233 294 237 315Q230 341 187 342L130 337Q99 335 95 317Z"
      fill="none" stroke="#f1dfc8" strokeWidth="2" strokeDasharray="4 4" />
    <g stroke="#a98871" strokeWidth="1.3" strokeLinejoin="round">
      <path d="m273 146 52-4 20 14-1 22-48 7-23-15Z" fill="#e5baa4" />
      <path d="m273 146 52-4 20 14-49 7Z" fill="url(#map-roof-lines)" />
      <path d="m296 163 49-7-1 22-48 7Z" fill="#f1d7c2" />
      <path d="m330 195 35-3 10 11-1 24-34 4-10-10Z" fill="#e5baa4" />
      <path d="m330 195 35-3 10 11-35 5Z" fill="url(#map-roof-lines)" />
      <path d="m340 208 35-5-1 24-34 4Z" fill="#f1d7c2" />
      <path d="m257 59 48-5 25 11-2 21-45 7-23-13Z" fill="#e4b894" />
      <path d="m257 59 48-5 25 11-47 8Z" fill="url(#map-roof-lines)" />
      <path d="m283 73 47-8-2 21-45 7Z" fill="#f3d8b3" />
      <path d="m293 301 45-8 19 13 1 22-45 7-19-11Z" fill="#c2aca0" />
      <path d="m293 301 45-8 19 13-43 9Z" fill="url(#map-roof-lines)" />
      <path d="m313 335 1-20 43-9 1 22Z" fill="#dfc8b4" />
      <path d="m328 333-1-13 20-4 1 14" fill="#9e9082" />
      <path d="m155 162 31-21 23 4 4 25-35 16-22-6Z" fill="#d7ba95" />
      <path d="m155 162 31-21 23 4-29 21Z" fill="#c68d6f" />
      <path d="m180 166 29-21 4 25-35 16Z" fill="#f2d4aa" />
      <path d="m185 181 1-11 7-5 1 12" fill="#66805e" />
      <path d="m181 166 27-18 3 5-29 19Z" fill="#83a181" />
    </g>
    <path d="m302 171 4-1m5 0 4-1m5-1 4-1m5-1 4-1m12 50 4-1m6-1 4-1m6-1 4-1m-69-131 4-1m7-1 4-1m6-1 4-1"
      stroke="#a98871" strokeWidth="2.6" strokeLinecap="round" />
    <path d="m68 191 21-1 9 4-21 3Z" fill="#d0aa7d" stroke="#a88b66" />
    <path d="m77 197-1 5m21-8v5m-51 24 3-4 2 3 4-4m57 15 3-5 3 3 2-4m20 79 3-4 2 4 3-5m65 16 3-5 2 3"
      fill="none" stroke="#899b72" strokeLinecap="round" />
    {[[43, 38], [152, 41], [44, 173], [120, 173], [130, 216], [65, 248], [276, 230], [354, 240],
      [78, 309], [113, 342], [239, 287], [368, 292], [237, 76]].map(([x, y]) => <Tree key={x} x={x} y={y} />)}
    <g transform="translate(353 41)" className="map-compass">
      <circle r="14" fill="#faf6ef" stroke="#c6aa8c" strokeDasharray="2 2" />
      <path d="m0-11 5 16L0 2l-5 3Z" fill="#98634a" /><path d="m0 10 5-5L0 2l-5 3Z" fill="#dfb996" />
      <text y="-19" textAnchor="middle">北</text>
    </g>
  </g>;
}

function ZoneLabel({ x, y, width, text, tone }: {
  x: number; y: number; width: number; text: string; tone: 'sage' | 'blue' | 'red' | 'gold';
}) {
  return <g className={`zone-label zone-${tone}`} transform={`translate(${x} ${y})`}>
    <rect x={-width / 2} y="-11" width={width} height="22" rx="8" />
    <text textAnchor="middle" dominantBaseline="central">{text}</text>
  </g>;
}

function recentSightings(pet: PetCard) {
  return pet.logs.filter((log) => log.type === 'sighting').map((log) => {
    if (!log.placeId || !log.observedAt || !Number.isFinite(Date.parse(log.observedAt))) {
      throw new Error(`${pet.dexNumber} 的目击线索 ${log.id} 缺少有效地标或时间。`);
    }
    const base = getPlace(log.placeId);
    const place = log.point ? { ...base, x: log.point.x, y: log.point.y, name: log.location || base.name } : { ...base, name: log.location || base.name };
    return { id: log.id, place, observedAt: log.observedAt };
  }).sort((first, second) => Date.parse(second.observedAt) - Date.parse(first.observedAt)).slice(0, 3);
}

function SelectedZone({ pet, place, sightings }: {
  pet: PetCard; place: CommunityPlace; sightings: ReturnType<typeof recentSightings>;
}) {
  const { x, y, radius } = place;
  if (!pet.unlocked) return <g>
    <circle cx={x} cy={y} r={radius} className="map-area clue-area" />
    <ZoneLabel x={x} y={y - 38} width={86} text="待相遇线索" tone="gold" />
  </g>;
  if (pet.category === 'lost') {
    const ordered = [...sightings].reverse();
    return <g>
      <circle cx={x} cy={y} r={radius} className="map-area radar-area" />
      <circle cx={x} cy={y} r={radius - 10} className="map-area radar-inner" />
      {ordered.length > 1 && <polyline className="sighting-line"
        points={ordered.map(({ place: spot }) => `${spot.x},${spot.y}`).join(' ')} />}
      {ordered.map(({ id, place: spot }, index) => {
        const latest = index === ordered.length - 1;
        const shortSpot = spot.name.length > 8 ? `${spot.name.slice(0, 7)}…` : spot.name;
        const badgeText = `最新目击 · ${shortSpot} · 待核实`;
        const badgeWidth = Math.min(248, Math.max(154, badgeText.length * 10.6 + 22));
        const half = badgeWidth / 2 + 8;
        const badgeX = Math.min(MAP_SIZE - half, Math.max(half, spot.x));
        const nearRadar = Math.hypot(spot.x - x, spot.y - y) < 42;
        const badgeY = nearRadar || spot.y < 64 ? Math.min(MAP_SIZE - 18, spot.y + 34) : spot.y - 34;
        return <g key={id} className={`sighting-dot${latest ? ' sighting-dot-latest' : ''}`}>
          <circle cx={spot.x} cy={spot.y} r="20" className="sighting-point" />
          <circle cx={spot.x + 13} cy={spot.y - 13} r="8.5" className="sighting-order-bg" />
          <text x={spot.x + 13} y={spot.y - 13} textAnchor="middle" dominantBaseline="central" className="sighting-order-text">
            {index + 1}
          </text>
          {latest && <g className="latest-sighting-badge" transform={`translate(${badgeX} ${badgeY})`}>
            <rect x={-badgeWidth / 2} y="-12" width={badgeWidth} height="24" rx="12" />
            <text textAnchor="middle" dominantBaseline="central">{badgeText}</text>
          </g>}
        </g>;
      })}
      <ZoneLabel x={x} y={y - 40} width={94} text="失散重逢雷达" tone="red" />
    </g>;
  }

  if (pet.mapLocation?.meaning === 'home-area') {
    const stops = pet.walkPlaceIds?.map(getPublicPlace);
    return <g>
      <rect x={x - radius} y={y - radius * .77} width={2 * radius} height={radius * 1.54} rx="27" className="map-area home-area" />
      {stops && <>
        {stops.length > 1 && <polyline className="walk-line" points={stops.map((stop) => `${stop.x},${stop.y}`).join(' ')} />}
        {stops.map((stop) => <circle key={stop.id} cx={stop.x} cy={stop.y} r="23" className="walk-point" />)}
        <ZoneLabel x={stops[0].x} y={stops[0].y - 39} width={108} text="常相遇遛弯点" tone="blue" />
      </>}
      <ZoneLabel x={x} y={y - 39} width={72} text="居住片区" tone="blue" />
    </g>;
  }
  if (pet.mapLocation?.meaning === 'encounter') return <g>
    <path d={`M${x - 8} ${y + 17}l8 10 8-10Z`} className="encounter-tail" />
    <circle cx={x} cy={y} r="23" className="map-area encounter-area" />
    <ZoneLabel x={x} y={y - 37} width={98} text="首次相遇地点" tone="gold" />
  </g>;
  return <g>
    <circle cx={x} cy={y} r={radius} className="map-area roaming-area" />
    <ZoneLabel x={x} y={y - 38} width={86} text="常相遇片区" tone="sage" />
  </g>;
}

function MarkerAvatar({ pet }: { pet: PetCard }) {
  return <span className={`marker-avatar${pet.unlocked ? '' : ' marker-mystery'}`} aria-hidden="true">
    {pet.unlocked ? <Photo src={pet.imageUrl} alt="" sizes="34px" /> :
      <><PetSilhouette species={pet.species} /><b>?</b></>}
  </span>;
}

function MapPreview({ pet, place, group, sightings, onSelect, onClear, onDetail, onSheet }: {
  pet: PetCard; place: CommunityPlace; group: PetCard[]; sightings: ReturnType<typeof recentSightings>;
  onSelect: (pet: PetCard) => void; onClear: () => void; onDetail: (pet: PetCard) => void; onSheet: (sheet: Sheet) => void;
}) {
  const lost = pet.category === 'lost' ? lostProfileFor(pet) : null;
  const connection = pet.unlocked && neighborConnection(pet);
  const meaning = !pet.unlocked ? '待相遇线索' : lost ? '登记最后出现' : mapLocationLabels[pet.mapLocation!.meaning];
  const latestEncounter = pet.logs.find((log) => log.type === 'encounter' && !log.commentOnly
    && (pet.mapLocation?.meaning !== 'encounter' || log.placeId === pet.mapLocation.placeId));
  const time = lost ? mapTime.format(new Date(lost.lastSeenAt)) : pet.unlocked
    ? pet.neighborProfile?.walkRoutine ?? (latestEncounter && mapTime.format(new Date(latestEncounter.timestamp))) : null;
  const scene = !pet.unlocked ? { type: 'clue', label: '查看寻宝线索', icon: MapPin, tone: 'primary' } as const :
    pet.category === 'lost' ? { type: 'sighting', label: '记录目击线索', icon: Radar, tone: 'danger' } as const :
    pet.category === 'stray' ? { type: 'care', label: '投喂 / 换水记录', icon: Droplets, tone: 'green' } as const :
    pet.species === 'dog' ? { type: 'sitting', label: '约着一起遛狗', icon: Footprints, tone: 'blue' } as const :
    { type: 'sitting', label: '邻里互助代喂', icon: HeartHandshake, tone: 'blue' } as const;
  const SceneIcon = scene.icon;
  return <section className="map-preview paper" aria-label="相遇地点预览">
    <div className="map-preview-heading">
      <MarkerAvatar pet={pet} />
      <div className="map-preview-info">
        <h2><small>{pet.dexNumber}</small>{pet.unlocked ? pet.name : '待相遇'}<SpeciesTag species={pet.species} /></h2>
        <p>{meaning} · {place.name}{time && ` · ${time}`}</p>
      </div>
      <button className="icon-button preview-close" aria-label="关闭地图预览" onClick={onClear}><X size={17} /></button>
    </div>
    {connection && <p className="neighbor-connection"><HeartHandshake size={14} />{connection}</p>}
    {sightings.length > 0 && <div className="map-sighting-timeline" aria-label="目击时间线">
      <div className="map-sighting-note">
        <strong>目击时间线（近 {sightings.length} 条）</strong>
        <span>{sightings.length > 1 ? '按目击时间连接，待核实' : '最新目击，待核实'}</span>
      </div>
      <ol className="map-sighting-list">
        {[...sightings].reverse().map((item, index, list) => {
          const latest = index === list.length - 1;
          return <li key={item.id} className={latest ? 'is-latest' : undefined}>
            <span className="sighting-step">{index + 1}</span>
            <span className="sighting-place">{item.place.name}</span>
            <time dateTime={item.observedAt}>{mapTime.format(new Date(item.observedAt))}</time>
            {latest && <em>最新</em>}
          </li>;
        })}
      </ol>
    </div>}
    {group.length > 1 && <div className="map-pet-switch" role="group" aria-label="切换同一地标的毛孩">
      {group.map((member) => <button key={member.id} className="chip" aria-pressed={member.id === pet.id}
        onClick={() => { if (member.id !== pet.id) onSelect(member); }}>{petLabel(member)}</button>)}
    </div>}
    <div className="map-preview-actions">
      <button className={`button ${scene.tone}`} onClick={() => onSheet({ type: scene.type, pet })}><SceneIcon size={16} />{scene.label}</button>
      {pet.unlocked && <button className="button secondary" onClick={() => onDetail(pet)}>查看图鉴详情<ArrowUpRight size={15} /></button>}
    </div>
  </section>;
}

function markerKey(place: CommunityPlace) {
  return `${place.id}:${Math.round(place.x)},${Math.round(place.y)}`;
}

export function CommunityMap({ pets, roster, selectedId, onSelect, onClear, onDetail, onSheet }: {
  pets: PetCard[]; roster: PetCard[]; selectedId: string | null;
  onSelect: (pet: PetCard, showClue?: boolean) => void; onClear: () => void;
  onDetail: (pet: PetCard) => void; onSheet: (sheet: Sheet) => void;
}) {
  const groups = new Map<string, { key: string; place: CommunityPlace; pets: PetCard[] }>();
  const selected = pets.find((pet) => pet.id === selectedId);
  const place = selected && petMapPlace(selected);
  const sightings = selected?.unlocked && selected.category === 'lost' ? recentSightings(selected) : [];
  for (const pet of [...pets].sort((first, second) => priority(first) - priority(second))) {
    const petPlace = petMapPlace(pet);
    if (!petPlace) continue;
    const key = markerKey(petPlace);
    const group = groups.get(key);
    if (group) group.pets.push(pet);
    else groups.set(key, { key, place: petPlace, pets: [pet] });
  }
  const markers = [...groups.values()];

  return <div className="community-map">
    <EncounterTicker pets={roster} onSelect={(pet) => onSelect(pet, false)} />
    <figure className="map-canvas" onClick={onClear}>
      <svg className="map-drawing" viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} role="img" aria-label="手绘街区地标与相遇位置">
        <MapArtwork />
        {selected && place && <SelectedZone pet={selected} place={place} sightings={sightings} />}
        {COMMUNITY_PLACES.map(({ id, x, y, label }) => <text key={id} x={x} y={y + 37}
          textAnchor="middle" className="map-landmark">{label}</text>)}
        <g className="map-legend" transform="translate(16 371)">
          <rect width="176" height="21" rx="5" />
          <text x="8" y="14">街区示意图 · 位置为大致范围</text>
        </g>
        {!selectedId && <AmbientBubble markers={markers} />}
      </svg>
      {markers.map(({ key, place, pets: group }) => {
        const [lead, next] = group;
        const active = group.some((pet) => pet.id === selectedId);
        return <button key={key} className={`map-marker${active ? ' marker-selected' : ''}`}
          style={{ left: `${place.x / MAP_SIZE * 100}%`, top: `${place.y / MAP_SIZE * 100}%` }}
          aria-label={`${place.name} · ${petLabel(lead)}${next ? ` · 共 ${group.length} 只毛孩` : ''}`} aria-pressed={active}
          onClick={(event) => { event.stopPropagation(); onSelect(lead); }}>
          {next && <span className="marker-under"><MarkerAvatar pet={next} /></span>}
          {lead.category === 'lost' && <span className="marker-pulse" aria-hidden="true" />}
          <MarkerAvatar pet={lead} />
          {group.some((pet) => pet.category === 'neighbor') && <span className="marker-home" aria-hidden="true"><House size={9} /></span>}
          {lead.category === 'lost' && <span className="marker-lost">走失</span>}
          {next && <span className="marker-count">+{group.length - 1}</span>}
        </button>;
      })}
    </figure>
    {selected && place && <MapPreview pet={selected} place={place} group={groups.get(markerKey(place))!.pets}
      sightings={sightings} onSelect={onSelect} onClear={onClear} onDetail={onDetail} onSheet={onSheet} />}
  </div>;
}
