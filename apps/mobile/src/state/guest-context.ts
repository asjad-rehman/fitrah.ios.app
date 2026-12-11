import { createContext, useContext } from 'react';

export type StartingPoint = 'exploring' | 'new_muslim' | 'returning' | 'ramadan' | 'practice';
export type GuestState = { schemaVersion: 1; startingPoint: StartingPoint | null };
export type GuestContextValue = {
  state: GuestState;
  ready: boolean;
  choose: (point: StartingPoint) => Promise<void>;
  reset: () => Promise<void>;
};
export const GuestContext = createContext<GuestContextValue | null>(null);

export function useGuest() {
  const value = useContext(GuestContext);
  if (!value) throw new Error('useGuest must be inside GuestProvider');
  return value;
}
