import type { Ref } from 'react';
import { COMMUNITY_PLACES } from '@/data/places';

export function PlaceSelect({ label, invalid, onChange, selectRef }: {
  label: string;
  invalid?: boolean;
  onChange?: (value: string) => void;
  selectRef?: Ref<HTMLSelectElement>;
}) {
  return <label className="field">{label}
    <select ref={selectRef} name="placeId" defaultValue="" required aria-invalid={invalid || undefined}
      aria-describedby={invalid ? 'encounter-place-error' : undefined} onChange={(event) => onChange?.(event.target.value)}>
      <option value="" disabled>选择街区地标</option>
      {COMMUNITY_PLACES.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
    </select>
  </label>;
}
