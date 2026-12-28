import { createContext, use, useSyncExternalStore, type ReactNode } from 'react';
import type { GameStore } from './store';
import type { GameState } from './types';

const GameContext = createContext<GameStore | null>(null);

export function GameProvider({ store, children }: { store: GameStore; children: ReactNode }) {
  return <GameContext value={store}>{children}</GameContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGameStore(): GameStore {
  const store = use(GameContext);
  if (!store) {
    throw new Error('useGameStore needs a GameProvider');
  }
  return store;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGame(): GameState {
  const store = useGameStore();
  return useSyncExternalStore(store.subscribe, store.getState);
}
