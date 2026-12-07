import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isValidPosition, type Position } from '@/lib/bible';
import { FONT_DEFAULT, FONT_MAX, FONT_MIN } from '@/lib/theme';

const STORAGE_KEY = 'bible-app/state/v1';

type Saved = {
  position: Position;
  fontSize: number;
};

const DEFAULT_STATE: Saved = {
  position: { book: 1, chapter: 1 },
  fontSize: FONT_DEFAULT,
};

type Store = Saved & {
  ready: boolean;
  setPosition: (p: Position) => void;
  setFontSize: (size: number) => void;
};

const StoreContext = createContext<Store | null>(null);

function sanitize(raw: unknown): Saved {
  const s = { ...DEFAULT_STATE };
  if (raw && typeof raw === 'object') {
    const r = raw as Partial<Saved>;
    if (r.position && isValidPosition(r.position)) s.position = r.position;
    if (typeof r.fontSize === 'number') s.fontSize = Math.min(FONT_MAX, Math.max(FONT_MIN, r.fontSize));
  }
  return s;
}

/** 마지막으로 읽은 곳과 글자 크기를 휴대폰에 저장한다. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => setState(sanitize(json ? JSON.parse(json) : null)))
      .catch(() => setState(DEFAULT_STATE))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const setPosition = useCallback((position: Position) => setState((s) => ({ ...s, position })), []);
  const setFontSize = useCallback(
    (size: number) => setState((s) => ({ ...s, fontSize: Math.min(FONT_MAX, Math.max(FONT_MIN, size)) })),
    [],
  );

  const value = useMemo(() => ({ ...state, ready, setPosition, setFontSize }), [state, ready, setPosition, setFontSize]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider 안에서만 쓸 수 있습니다');
  return store;
}
