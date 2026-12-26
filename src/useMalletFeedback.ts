import { useCallback, useEffect, useRef, useState } from 'react';
import type { Snapshot } from './domain';
import { playKnock } from './sound';

export const MALLET_DRAW_MS = 260;
export const MALLET_IDLE_MS = 1100;
type Pending = { state: Snapshot; hits: number };

/** Counts are applied immediately by the bridge; feedback waits for the first draw. */
export function useMalletFeedback() {
  const [active, setActive] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [gain, setGain] = useState(0);
  const activeRef = useRef(false);
  const readyRef = useRef(false);
  const pending = useRef<Pending | null>(null);
  const lastPulse = useRef(-Infinity);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gainTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const strike = useCallback((state: Snapshot, hits: number) => {
    if (state.prefs.sound) playKnock(state.prefs.volume, state.combo);
    const now = performance.now();
    if (now - lastPulse.current >= 40) {
      setPulse(value => value + 1);
      lastPulse.current = now;
    }
    setGain(value => value + hits);
    clearTimeout(gainTimer.current);
    gainTimer.current = setTimeout(() => setGain(0), 600);
  }, []);

  const drawn = useCallback(() => {
    if (!activeRef.current || readyRef.current) return;
    readyRef.current = true;
    const queued = pending.current;
    pending.current = null;
    // A fast burst during the draw shares the first impact, not the count.
    if (queued) strike(queued.state, queued.hits);
  }, [strike]);

  const hit = useCallback((state: Snapshot, hits: number) => {
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      activeRef.current = false;
      readyRef.current = false;
      pending.current = null;
      setActive(false);
    }, MALLET_IDLE_MS);
    if (!activeRef.current) {
      activeRef.current = true;
      readyRef.current = false;
      setActive(true);
      setCycle(value => value + 1);
    }
    if (readyRef.current) strike(state, hits);
    else pending.current = { state, hits: (pending.current?.hits ?? 0) + hits };
  }, [strike]);

  const reset = useCallback(() => {
    clearTimeout(idleTimer.current);
    clearTimeout(gainTimer.current);
    activeRef.current = false;
    readyRef.current = false;
    pending.current = null;
    lastPulse.current = -Infinity;
    setActive(false);
    setPulse(0);
    setGain(0);
  }, []);

  useEffect(() => () => {
    clearTimeout(idleTimer.current);
    clearTimeout(gainTimer.current);
    pending.current = null;
    activeRef.current = false;
    readyRef.current = false;
  }, []);
  return { active, cycle, pulse, gain, hit, drawn, reset };
}
