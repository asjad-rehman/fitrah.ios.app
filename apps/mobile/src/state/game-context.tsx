import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { PropsWithChildren } from 'react';
import type { HostName, Unit } from '../content/world';
import {
  GAME_STORAGE_KEY,
  OUTFITS,
  applyEvent,
  chooseGuide,
  emptyGame,
  guideOf,
  hostFor,
  levelFor,
  openChest,
  ownedOutfits,
  parseGame,
  questsFor,
  rollOver,
  sparkTotal,
  wear,
  type GameEvent,
  type GameState,
  type Outfit,
  type Quest,
} from './game';
import { useGuest } from './guest-context';

interface GameContextValue {
  game: GameState;
  ready: boolean;
  sparks: number;
  level: ReturnType<typeof levelFor>;
  quests: (Quest & { done: number })[];
  owned: Outfit[];
  send: (event: GameEvent) => void;
  open: (unit: Unit) => void;
  toggleOutfit: (id: string) => void;
  /** The learner's guide, and who hosts a place once the guide stands in for Fanoos. */
  guide: HostName;
  hostFor: (host: HostName) => HostName;
  chooseGuide: (guide: HostName) => void;
  resetGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: PropsWithChildren) {
  const { state: guest } = useGuest();
  const [game, setGame] = useState<GameState>(() => emptyGame(new Date()));
  const [ready, setReady] = useState(false);
  const current = useRef(game);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(GAME_STORAGE_KEY)
      .catch(() => null)
      .then((raw) => {
        if (!mounted) return;
        current.current = parseGame(raw, new Date());
        setGame(current.current);
        setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const save = useCallback((next: GameState) => {
    if (next === current.current) return;
    current.current = next;
    setGame(next);
    // One write at a time, so an older state can never land after a newer one.
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(next)))
      .catch(() => {});
  }, []);

  const value = useMemo<GameContextValue>(() => {
    const today = rollOver(game, new Date());
    const sparks = sparkTotal(game, guest);
    return {
      game: today,
      ready,
      sparks,
      level: levelFor(sparks),
      quests: questsFor(today.today.date).map((q) => ({
        ...q,
        done: Math.min(q.target, today.today.counts[q.counter] ?? 0),
      })),
      owned: ownedOutfits(game),
      send: (event) => save(applyEvent(current.current, event, new Date())),
      open: (unit) => save(openChest(current.current, unit, guest)),
      toggleOutfit: (id) => save(wear(current.current, id)),
      guide: guideOf(game),
      hostFor: (host) => hostFor(game, host),
      chooseGuide: (guide) => save(chooseGuide(current.current, guide)),
      // The guide is a choice, not progress, so a reset keeps it.
      resetGame: () =>
        save({ ...emptyGame(new Date()), ...(game.guide ? { guide: game.guide } : {}) }),
    };
  }, [game, guest, ready, save]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be inside GameProvider');
  return value;
}

/** What a character is wearing, if anything. Safe outside the provider. */
export function useOutfit(name: HostName): Outfit | undefined {
  const id = useContext(GameContext)?.game.outfits[name];
  return OUTFITS.find((o) => o.id === id);
}
