import { useId } from 'react';
import type { MilestoneBadgeId } from '@/types/pet';

function PawSeal() {
  return <g fill="currentColor" stroke="var(--medal-edge)" strokeWidth=".65">
    <ellipse cx="21.5" cy="28" rx="3.5" ry="5" transform="rotate(-27 21.5 28)" />
    <ellipse cx="28.3" cy="23" rx="3.5" ry="5.2" transform="rotate(-9 28.3 23)" />
    <ellipse cx="35.7" cy="23" rx="3.5" ry="5.2" transform="rotate(9 35.7 23)" />
    <ellipse cx="42.5" cy="28" rx="3.5" ry="5" transform="rotate(27 42.5 28)" />
    <path d="M32 29c4 0 4.8 4.2 9 7.3 4.5 3.4 2.7 9.7-2.7 9.7-2.2 0-4-1.5-6.3-1.5S27.9 46 25.7 46c-5.4 0-7.2-6.3-2.7-9.7 4.2-3.1 5-7.3 9-7.3Z" />
  </g>;
}

const medalShapes: Record<MilestoneBadgeId, string> = {
  'first-five': 'M32 4 47 8Q53 10 55 16L60 31Q61 34 59 39L53 50Q51 55 46 57L32 61 18 57Q13 55 11 50L5 39Q3 34 4 31L9 16Q11 10 17 8Z',
  'cat-dog-duo': 'M32 5Q44 11 55 12V33C55 45 44 55 32 60 20 55 9 45 9 33V12Q20 11 32 5Z',
  'all-eight': 'M32 4 40 8 49 8 53 16 60 21 59 30 62 38 56 44 53 53 44 55 37 61 29 58 20 60 14 53 6 49 6 40 2 32 6 24 6 15 14 11 20 5 28 7Z',
};

function MedalMark({ id }: { id: MilestoneBadgeId }) {
  switch (id) {
    case 'first-five': return <PawSeal />;
    case 'cat-dog-duo':
      return <g fill="currentColor" stroke="var(--medal-edge)" strokeWidth=".7" strokeLinejoin="round">
        <path d="M17 33V22l6 4a11 11 0 0 1 6 0l5-4v12c0 4-4 7-8.5 7S17 38 17 33Z" />
        <path d="M36 29c2.5-2 7.5-2 10 0l3.8 4c1.8 2.3-.6 5.3-3 3.8-.2 4.3-2.2 7.2-5.8 7.2s-5.6-2.9-5.8-7.2c-2.4 1.5-4.8-1.5-3-3.8Z" />
        <path d="M21 33h.1m7.9 0h.1m-5.1 3.2 1.5 1 1.5-1M37 34h.1m7.8 0h.1m-5.5 3.8 1.5 1 1.5-1"
          fill="none" strokeLinecap="round" strokeWidth="1.4" />
      </g>;
    case 'all-eight':
      return <g fill="currentColor" stroke="var(--medal-edge)" strokeWidth=".7" strokeLinejoin="round">
        <path d="m32 17 4.4 9.4 10.3 1.4-7.5 7.3 1.8 10.3-9-4.8-9 4.8 1.8-10.3-7.5-7.3 10.3-1.4Z" />
        <path d="m32 17 0 15 14.7-4.2M32 32l-9 13.4m9-13.4 9 13.4m-9-13.4-14.7-4.2" fill="none" />
      </g>;
  }
}

type EnamelBadgeProps = { id: MilestoneBadgeId } & (
  | { earned: true; progress?: never }
  | { earned: boolean; progress: number }
);

export function EnamelBadge({ id, earned, progress }: EnamelBadgeProps) {
  const gradient = useId();
  const shape = medalShapes[id];
  return <svg className={`enamel-medal medal-${id}${earned ? '' : ' medal-locked'}`}
    viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id={gradient} x2=".85" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="var(--medal-light)" />
        <stop offset=".46" stopColor="var(--medal-fill)" />
        <stop offset=".48" stopColor="var(--medal-shadow)" />
        <stop offset="1" stopColor="var(--medal-fill)" />
      </linearGradient>
    </defs>
    {!earned && <g transform="rotate(-90 32 32)" fill="none" strokeWidth="3.5">
      <circle cx="32" cy="32" r="29" className="medal-ring-track" />
      <circle cx="32" cy="32" r="29" pathLength="1" strokeDasharray={`${progress} 1`} className="medal-ring-progress" />
    </g>}
    <g transform={earned ? undefined : 'translate(8.96 8.96) scale(.72)'}>
      <path d={shape} fill="var(--medal-edge)" transform="translate(0 2)" />
      <path d={shape} fill={`url(#${gradient})`} stroke="var(--medal-edge)" strokeWidth="1.35" />
      <path d={shape} transform="translate(4.6 4.6) scale(.85625)" fill="none"
        stroke="var(--medal-trim)" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="20" fill="none" stroke="var(--medal-trim)" strokeWidth=".7" strokeDasharray="1 2.3" />
      <MedalMark id={id} />
    </g>
  </svg>;
}

export function CoverEmblem() {
  const gradient = useId();
  return <svg className="cover-emblem" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <linearGradient id={`${gradient}-gold`} x2=".77" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#fff0bf" /><stop offset=".48" stopColor="#d69248" />
        <stop offset=".5" stopColor="#fce2a4" /><stop offset="1" stopColor="#b87438" />
      </linearGradient>
      <linearGradient id={`${gradient}-enamel`} x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#cc7749" /><stop offset=".46" stopColor="#a14b2d" />
        <stop offset=".48" stopColor="#963e25" /><stop offset="1" stopColor="#b85b34" />
      </linearGradient>
    </defs>
    <circle cx="60" cy="62" r="52" fill="#864222" />
    <circle cx="60" cy="58" r="52" fill={`url(#${gradient}-gold)`} stroke="#87451f" strokeWidth="1.25" />
    <circle cx="60" cy="58" r="45" fill={`url(#${gradient}-enamel)`} stroke="#74381f" strokeWidth="1.25" />
    <circle cx="60" cy="58" r="40.5" fill="none" stroke="#ffdca1" strokeWidth=".8" />
    <circle cx="60" cy="58" r="36" fill="none" stroke="#ffdca1" strokeWidth="1" strokeDasharray="1 3.3" opacity=".7" />
    <path d="M30 57h10m-5-5v10m45-5h10m-5-5v10M56 83h8m-4-4v8" fill="none"
      stroke="#ffe3ad" strokeWidth="1.25" strokeLinecap="round" />
    <g transform="translate(15 9) scale(1.40625)"><PawSeal /></g>
  </svg>;
}
