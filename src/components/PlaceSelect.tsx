'use client';

import { MapPin } from 'lucide-react';
import { type PointerEvent, type Ref } from 'react';
import { COMMUNITY_PLACES, MAP_SIZE, nearestPlace } from '@/data/places';
import type { MapPoint, PlaceId } from '@/types/pet';
import { MapArtwork } from './CommunityMap';

export interface PickedLocation {
  placeId: PlaceId;
  locationName: string;
  point?: MapPoint;
}

export function PlaceSelect({ label, value, invalid, onChange, focusRef }: {
  label: string;
  value: PickedLocation | null;
  invalid?: boolean;
  onChange: (next: PickedLocation) => void;
  focusRef?: Ref<HTMLInputElement>;
}) {
  const activePoint = value?.point ?? (value ? COMMUNITY_PLACES.find((item) => item.id === value.placeId) : undefined);

  function handleMapTap(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((event.clientX - rect.left) / rect.width) * MAP_SIZE;
    const rawY = ((event.clientY - rect.top) / rect.height) * MAP_SIZE;
    const x = Math.round(Math.min(MAP_SIZE - 18, Math.max(18, rawX)));
    const y = Math.round(Math.min(MAP_SIZE - 26, Math.max(18, rawY)));
    const nearest = nearestPlace(x, y);
    const close = Math.hypot(nearest.x - x, nearest.y - y) <= 26;
    onChange({
      placeId: nearest.id,
      locationName: close ? nearest.name : `${nearest.name}附近`,
      point: { x, y },
    });
  }

  function pickPreset(placeId: PlaceId) {
    const place = COMMUNITY_PLACES.find((item) => item.id === placeId);
    if (!place) return;
    onChange({
      placeId: place.id,
      locationName: place.name,
      point: { x: place.x, y: place.y },
    });
  }

  return (
    <fieldset className={`place-picker${invalid ? ' place-picker-invalid' : ''}`}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? 'encounter-place-error' : undefined}>
      <legend>{label}</legend>
      <div className="mini-map-box">
        <svg className="mini-map-svg" viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
          role="application" aria-label="点击地图任意位置落针定位"
          onPointerDown={handleMapTap}>
          <MapArtwork />
          {COMMUNITY_PLACES.map((place) => (
            <g key={place.id} className="mini-map-landmark">
              <circle cx={place.x} cy={place.y} r="5.5" />
              <text x={place.x} y={place.y + 20} textAnchor="middle" className="map-landmark">{place.label}</text>
            </g>
          ))}
          {activePoint && (
            <g className="mini-map-pin" transform={`translate(${activePoint.x} ${activePoint.y})`}>
              <circle r="18" className="mini-pin-halo" />
              <path d="M0 0 C-7 -10 -12 -15 -12 -22 A12 12 0 1 1 12 -22 C12 -15 7 -10 0 0 Z" className="mini-pin-drop" />
              <circle cy="-22" r="4.5" fill="#fff9ed" />
            </g>
          )}
        </svg>
        <span className="mini-map-tip">
          <MapPin size={12} />{activePoint ? '已落针，可点击地图微调位置' : '点击地图任意位置落针定位'}
        </span>
      </div>
      <div className="chips place-quick-chips">
        {COMMUNITY_PLACES.map((place) => (
          <button
            key={place.id}
            type="button"
            className="chip"
            aria-pressed={value?.placeId === place.id && value.locationName === place.name}
            onClick={() => pickPreset(place.id)}
          >
            {place.label}
          </button>
        ))}
      </div>
      <label className="field place-name-field">
        地点描述（可自由编辑）
        <input
          ref={focusRef}
          type="text"
          maxLength={40}
          placeholder="点击上方地图定位，或直接输入具体位置"
          value={value?.locationName ?? ''}
          onChange={(event) => {
            const text = event.target.value;
            const fallbackPlace = value?.placeId ?? COMMUNITY_PLACES[0].id;
            onChange({
              placeId: fallbackPlace,
              locationName: text,
              point: value?.point,
            });
          }}
        />
      </label>
    </fieldset>
  );
}
