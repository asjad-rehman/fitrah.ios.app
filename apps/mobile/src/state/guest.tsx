import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

const KEY = 'sabilo.mobile.guest.v1';
import { GuestContext, type GuestState, type StartingPoint } from './guest-context';

const empty: GuestState = { schemaVersion: 1, startingPoint: null };

function isGuestState(value: unknown): value is GuestState {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    item.schemaVersion === 1 &&
    (item.startingPoint === null ||
      ['exploring', 'new_muslim', 'returning', 'ramadan', 'practice'].includes(
        String(item.startingPoint),
      ))
  );
}

export function GuestProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<GuestState>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        try {
          const parsed: unknown = JSON.parse(raw);
          if (isGuestState(parsed)) setState(parsed);
        } catch {
          // Invalid local data is ignored; the guest can choose again.
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const choose = useCallback(async (point: StartingPoint) => {
    const next: GuestState = { schemaVersion: 1, startingPoint: point };
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    setState(next);
  }, []);

  const reset = useCallback(async () => {
    await AsyncStorage.removeItem(KEY);
    setState(empty);
  }, []);

  const value = useMemo(() => ({ state, ready, choose, reset }), [state, ready, choose, reset]);
  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}
