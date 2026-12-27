import AsyncStorage from '@react-native-async-storage/async-storage';
import { store, type State } from './store';

const KEY = 'ghaseel-makwa/v1';
/** The browser and device keep one JSON document. Replace with server sync when the backend exists. */
export async function hydrate() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) store.setState(JSON.parse(raw) as Partial<State>);
  } catch (e) { console.warn('Could not read saved demo data; starting fresh.', e); }
  store.setState({ hydrated: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => {
    const { db, lang, shopId, sidebarCollapsed, session } = store.getState();
    AsyncStorage.setItem(KEY, JSON.stringify({ db, lang, shopId, sidebarCollapsed, session: session?.remember ? session : null })).catch((e) => console.warn('Could not save demo data.', e));
  };
  store.subscribe(() => { clearTimeout(timer); timer = setTimeout(save, 150); });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', save);
}
export const wipe = () => AsyncStorage.removeItem(KEY);
