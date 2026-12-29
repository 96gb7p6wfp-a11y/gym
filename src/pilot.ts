// Fixed for the lifetime of a document. A mode change in another window must
// never redirect an in-flight save or an unload handler to the other store.
const modeKey = 'setline.open-pilot';
export const liveKey = 'setline.gym.v1';
export const pilotKey = 'pilot.' + liveKey;
function inPilot() {
  if (typeof window === 'undefined' || !window.location) return false;
  if (new URLSearchParams(window.location.search).get('pilot') === '1') return true;
  try { return window.localStorage.getItem(modeKey) === '1'; } catch { return false; }
}
export const pilot = inPilot();
export const scoped = (key: string) => pilot ? 'pilot.' + key : key;
export function switchWorkspace(enable: boolean) {
  const url = new URL(location.href);
  if (enable) {
    localStorage.setItem(modeKey, '1');
    url.searchParams.set('pilot','1');
  } else {
    localStorage.removeItem(modeKey);
    url.searchParams.delete('pilot');
  }
  location.replace(url.href);
}
