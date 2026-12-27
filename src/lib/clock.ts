import { useSyncExternalStore } from 'react';
/** One shared clock, so screens read the time without calling Date.now() while rendering. */
let now = Date.now(); const subs = new Set<() => void>(); let timer: ReturnType<typeof setInterval> | undefined;
const subscribe = (f: () => void) => {
  subs.add(f); timer ??= setInterval(() => { now = Date.now(); subs.forEach((g) => g()); }, 30000);
  return () => { subs.delete(f); if (!subs.size) { clearInterval(timer); timer = undefined; } };
};
/** Restarts from the real time whenever nothing was subscribed. */
const snapshot = () => { if (!timer && Date.now() - now > 1000) now = Date.now(); return now; };
export const useNow = () => useSyncExternalStore(subscribe, snapshot, snapshot);
