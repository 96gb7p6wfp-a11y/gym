import * as React from 'react';
import { DEFAULT_REST_VOLUME, RestAlertTimer, RestChime, type RestCompletion } from './rest-audio';

// App-wide service survives tab navigation and sheet mounting/unmounting.
const chime = new RestChime();
export function useRestAudio({ enabled, endsAt, volume = DEFAULT_REST_VOLUME, onElapsed, onComplete }: {
  enabled: boolean;
  endsAt: number | null;
  volume?: number;
  onElapsed: (deadline: number) => void;
  onComplete: (result: RestCompletion, deadline: number) => void;
}) {
  const callback = React.useRef({ onElapsed, onComplete });
  callback.current = { onElapsed, onComplete };
  const current = React.useRef({ enabled, endsAt }); current.current = { enabled, endsAt };
  const audioState = React.useSyncExternalStore(chime.subscribe, chime.getSnapshot, chime.getSnapshot);
  const timer = React.useRef<RestAlertTimer | null>(null);
  React.useEffect(() => { chime.setVolume(volume); }, [volume]);
  React.useEffect(() => {
    const instance = new RestAlertTimer({
      now: Date.now, visible: () => document.visibilityState === 'visible',
      schedule: (fn, delay) => window.setTimeout(fn, delay), cancel: handle => window.clearTimeout(handle as number),
      play: shouldPlay => chime.play({ shouldPlay }),
      onElapsed: deadline => callback.current.onElapsed(deadline),
      onComplete: (result, deadline) => {
        try { if (!result.resumed && document.visibilityState === 'visible' && typeof navigator.vibrate === 'function') navigator.vibrate([100, 60, 100]); }
        catch { /* Optional haptics must never prevent timer completion. */ }
        callback.current.onComplete(result, deadline);
      },
    });
    timer.current = instance;
    const resume = () => {
      instance.visibilityChanged();
      const state = current.current;
      if (document.visibilityState === 'visible' && state.enabled && state.endsAt !== null && state.endsAt > Date.now()) void chime.recover();
    };
    const suspend = () => instance.suspend();
    document.addEventListener('visibilitychange', resume); window.addEventListener('pageshow', resume); window.addEventListener('pagehide', suspend);
    return () => { instance.dispose(); timer.current = null; document.removeEventListener('visibilitychange', resume); window.removeEventListener('pageshow', resume); window.removeEventListener('pagehide', suspend); };
  }, []);
  React.useEffect(() => { timer.current?.update(endsAt, enabled); }, [endsAt, enabled]);
  const unlock = React.useCallback(() => chime.unlock(), []);
  const testSound = React.useCallback((volumeOverride?: number) => chime.play({ gesture: true, volume: volumeOverride }), []);
  return { unlock, testSound, audioState, recheckAudio: unlock };
}
