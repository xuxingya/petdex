'use client';

import { useId } from 'react';
import type { UserAvatarId } from '@/types/pet';
import { CoverEmblem } from './EnamelBadge';

export const USER_AVATARS: readonly { id: UserAvatarId; label: string }[] = [
  { id: 'cat-beanie', label: '橘猫帽' },
  { id: 'bucket-hat', label: '渔夫帽' },
  { id: 'glasses-lover', label: '眼镜党' },
  { id: 'bun-girl', label: '丸子头' },
  { id: 'shiba-hood', label: '柴犬帽' },
  { id: 'paw-classic', label: '经典爪印' },
];

export const DEFAULT_AVATAR_ID: UserAvatarId = 'cat-beanie';

export function isUserAvatarId(value: unknown): value is UserAvatarId {
  return typeof value === 'string' && USER_AVATARS.some((item) => item.id === value);
}

function AvatarIllustration({ id }: { id: Exclude<UserAvatarId, 'paw-classic'> }) {
  switch (id) {
    case 'cat-beanie':
      return <g>
        <circle cx="60" cy="60" r="46" fill="#fbe4c3" />
        {/* Warm sweater shoulders */}
        <path d="M25 104c4-18 17-27 35-27s31 9 35 27Z" fill="#d97b42" stroke="#6d3a1f" strokeWidth="2.2" />
        <path d="M49 77c4 4 18 4 22 0" fill="none" stroke="#fff3db" strokeWidth="2.5" strokeLinecap="round" />
        {/* Face */}
        <circle cx="60" cy="61" r="21" fill="#ffe6cc" stroke="#6d3a1f" strokeWidth="2.2" />
        {/* Cat-ear knit beanie */}
        <path d="M37 56c0-17 10-27 23-27s23 10 23 27c-8-4-38-4-46 0Z" fill="#e68a3e" stroke="#6d3a1f" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M39 45 36 27l14 10M81 45l3-18-14 10" fill="#e68a3e" stroke="#6d3a1f" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M41 42 40 32l7 6M79 42l1-10-7 6" fill="#ffd9b3" />
        <path d="M36 55c15-4 33-4 48 0" fill="none" stroke="#fff1d4" strokeWidth="3.5" strokeLinecap="round" />
        {/* Eyes, blush, smile */}
        <path d="M48 61q3-3.5 6 0M66 61q3-3.5 6 0" fill="none" stroke="#4f2a19" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="45" cy="66" rx="4" ry="2.2" fill="#f39d82" opacity=".7" />
        <ellipse cx="75" cy="66" rx="4" ry="2.2" fill="#f39d82" opacity=".7" />
        <path d="M55 68q5 4.5 10 0" fill="none" stroke="#6d3a1f" strokeWidth="2.2" strokeLinecap="round" />
      </g>;

    case 'bucket-hat':
      return <g>
        <circle cx="60" cy="60" r="46" fill="#e4efe0" />
        {/* Collar jacket */}
        <path d="M25 104c5-18 17-26 35-26s30 8 35 26Z" fill="#5e8c68" stroke="#364f3b" strokeWidth="2.2" />
        <path d="M47 78 60 88 73 78" fill="#fff7e8" stroke="#364f3b" strokeWidth="2" strokeLinejoin="round" />
        {/* Hair & face */}
        <path d="M37 64c0-15 10-25 23-25s23 10 23 25Z" fill="#5b3b29" />
        <circle cx="60" cy="63" r="20" fill="#ffe5cb" stroke="#4f2f20" strokeWidth="2.2" />
        {/* Sage bucket hat */}
        <path d="M39 49c2-15 10-21 21-21s19 6 21 21Z" fill="#6f9c76" stroke="#364f3b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M28 52c13-6 51-6 64 0-12 5-52 5-64 0Z" fill="#84b08b" stroke="#364f3b" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M40 48c12-2.5 28-2.5 40 0" fill="none" stroke="#f7e8c8" strokeWidth="2.6" strokeLinecap="round" />
        {/* Face */}
        <circle cx="52" cy="62" r="2.3" fill="#44271a" />
        <circle cx="68" cy="62" r="2.3" fill="#44271a" />
        <ellipse cx="46" cy="67" rx="3.8" ry="2" fill="#f39d82" opacity=".65" />
        <ellipse cx="74" cy="67" rx="3.8" ry="2" fill="#f39d82" opacity=".65" />
        <path d="M55 69q5 4.2 10 0" fill="none" stroke="#4f2f20" strokeWidth="2.2" strokeLinecap="round" />
      </g>;

    case 'glasses-lover':
      return <g>
        <circle cx="60" cy="60" r="46" fill="#f5ead8" />
        {/* Cozy cardigan */}
        <path d="M26 104c4-18 16-26 34-26s30 8 34 26Z" fill="#7c5643" stroke="#462b1f" strokeWidth="2.2" />
        <path d="M51 78h18v26H51Z" fill="#fff6e7" />
        {/* Soft wavy hair */}
        <path d="M34 72c-2-26 10-40 26-40s28 14 26 40c-6 4-46 4-52 0Z" fill="#523325" stroke="#3b2218" strokeWidth="2" />
        {/* Face */}
        <circle cx="60" cy="62" r="19.5" fill="#ffe8d1" stroke="#4f2f20" strokeWidth="2.2" />
        <path d="M41 54c6-8 14-10 19-6 7-5 15-3 19 6-8-4-14-3-19-1-6-3-12-3-19 1Z" fill="#523325" />
        {/* Round tortoiseshell glasses */}
        <circle cx="51.5" cy="62" r="6.8" fill="#ffffff55" stroke="#5d351e" strokeWidth="2.2" />
        <circle cx="68.5" cy="62" r="6.8" fill="#ffffff55" stroke="#5d351e" strokeWidth="2.2" />
        <path d="M58.3 62h3.4" stroke="#5d351e" strokeWidth="2.2" />
        <circle cx="51.5" cy="62.2" r="2" fill="#3f2317" />
        <circle cx="68.5" cy="62.2" r="2" fill="#3f2317" />
        <path d="M56 71q4 3.5 8 0" fill="none" stroke="#5d351e" strokeWidth="2" strokeLinecap="round" />
      </g>;

    case 'bun-girl':
      return <g>
        <circle cx="60" cy="60" r="46" fill="#fde3dc" />
        {/* Coral top */}
        <path d="M26 104c5-18 16-26 34-26s29 8 34 26Z" fill="#d96c59" stroke="#692d25" strokeWidth="2.2" />
        {/* Twin hair buns */}
        <circle cx="38" cy="39" r="10.5" fill="#4f2e22" stroke="#381f17" strokeWidth="2" />
        <circle cx="82" cy="39" r="10.5" fill="#4f2e22" stroke="#381f17" strokeWidth="2" />
        <path d="M44 45q-5-2-9-7M76 45q5-2 9-7" fill="none" stroke="#f7c46c" strokeWidth="2.8" strokeLinecap="round" />
        {/* Main hair & face */}
        <circle cx="60" cy="59" r="22" fill="#4f2e22" />
        <circle cx="60" cy="63" r="19.5" fill="#ffe7cf" stroke="#573123" strokeWidth="2.2" />
        <path d="M41 56c5-9 14-12 19-7 5-5 14-2 19 7-6-4-12-4-19-2-7-2-13-2-19 2Z" fill="#4f2e22" />
        {/* Cheerful face */}
        <circle cx="52" cy="63" r="2.2" fill="#442419" />
        <circle cx="68" cy="63" r="2.2" fill="#442419" />
        <ellipse cx="46" cy="67.5" rx="4" ry="2.2" fill="#f39180" opacity=".75" />
        <ellipse cx="74" cy="67.5" rx="4" ry="2.2" fill="#f39180" opacity=".75" />
        <path d="M55 69.5q5 4.8 10 0" fill="none" stroke="#692d25" strokeWidth="2.2" strokeLinecap="round" />
      </g>;

    case 'shiba-hood':
      return <g>
        <circle cx="60" cy="60" r="46" fill="#e6eff8" />
        {/* Shiba hoodie */}
        <path d="M24 104c5-18 17-27 36-27s31 9 36 27Z" fill="#e4a450" stroke="#6e421c" strokeWidth="2.2" />
        {/* Shiba ears */}
        <path d="M38 45 34 25l16 11M82 45l4-20-16 11" fill="#e4a450" stroke="#6e421c" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M40 41 38 30l8 7M80 41l2-11-8 7" fill="#fff3d9" />
        {/* Hood & cream inner cheeks */}
        <circle cx="60" cy="60" r="25" fill="#e4a450" stroke="#6e421c" strokeWidth="2.2" />
        <circle cx="60" cy="63" r="18.5" fill="#ffe8d0" stroke="#6e421c" strokeWidth="2" />
        {/* Cute shiba hood eyebrows */}
        <ellipse cx="52" cy="42" rx="3.2" ry="2" fill="#fff5df" />
        <ellipse cx="68" cy="42" rx="3.2" ry="2" fill="#fff5df" />
        {/* Face */}
        <circle cx="52.5" cy="63" r="2.2" fill="#46281a" />
        <circle cx="67.5" cy="63" r="2.2" fill="#46281a" />
        <ellipse cx="47" cy="67.5" rx="3.6" ry="2" fill="#f29b82" opacity=".7" />
        <ellipse cx="73" cy="67.5" rx="3.6" ry="2" fill="#f29b82" opacity=".7" />
        <path d="M55.5 69.5q4.5 4.2 9 0" fill="none" stroke="#5b341e" strokeWidth="2.2" strokeLinecap="round" />
      </g>;
  }
}

export function UserAvatar({ id, className }: { id: UserAvatarId; className?: string }) {
  const clip = useId();
  const gold = useId();
  if (id === 'paw-classic') {
    return <span className={`user-avatar-classic${className ? ` ${className}` : ''}`}><CoverEmblem /></span>;
  }
  return <svg className={`user-avatar-svg${className ? ` ${className}` : ''}`} viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <clipPath id={clip}><circle cx="60" cy="58" r="44" /></clipPath>
      <linearGradient id={gold} x2=".8" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#fff3c9" /><stop offset=".48" stopColor="#d7964c" />
        <stop offset=".5" stopColor="#fbe3a9" /><stop offset="1" stopColor="#b57135" />
      </linearGradient>
    </defs>
    <circle cx="60" cy="62" r="52" fill="#86422245" />
    <circle cx="60" cy="58" r="52" fill={`url(#${gold})`} stroke="#87451f" strokeWidth="1.4" />
    <circle cx="60" cy="58" r="45.5" fill="#fff9ee" stroke="#7c3e21" strokeWidth="1.2" />
    <g clipPath={`url(#${clip})`} transform="translate(0 -2)">
      <AvatarIllustration id={id} />
    </g>
    <circle cx="60" cy="58" r="44" fill="none" stroke="#fff2d2" strokeWidth="1.2" opacity=".85" />
  </svg>;
}
