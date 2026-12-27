import { useState } from 'react';
/** Applies a route parameter when it changes on a screen that stays mounted. */
export function useParam<V>(value: V | undefined, apply: (v: V) => void) {
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); if (value !== undefined) apply(value); }
}
