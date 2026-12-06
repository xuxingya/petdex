'use client';

import { useState, type Ref } from 'react';
import { COMMUNITY_PLACES } from '@/data/places';

export function PlaceSelect({ label, value, invalid, onChange, firstButtonRef }: {
  label: string;
  value?: string;
  invalid?: boolean;
  onChange?: (value: string) => void;
  firstButtonRef?: Ref<HTMLButtonElement>;
}) {
  const [internal, setInternal] = useState('');
  const selected = value !== undefined ? value : internal;

  function pick(id: string) {
    if (value === undefined) setInternal(id);
    onChange?.(id);
  }

  return (
    <fieldset className={`place-picker${invalid ? ' place-picker-invalid' : ''}`}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? 'encounter-place-error' : undefined}>
      <legend>{label}</legend>
      <input type="hidden" name="placeId" value={selected} />
      <div className="chips">
        {COMMUNITY_PLACES.map((place, index) => (
          <button
            key={place.id}
            ref={index === 0 ? firstButtonRef : undefined}
            type="button"
            className="chip"
            aria-pressed={selected === place.id}
            onClick={() => pick(place.id)}
          >
            {place.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
