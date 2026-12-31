import { useCallback, useEffect, useRef, useState } from "react";
import type { Snapshot } from "./domain";
import { StrokeClock, idle } from "./monkMotion";
import { playKnock } from "./sound";

export function useMalletFeedback(reducedPreference: boolean) {
  const clock = useRef(new StrokeClock()),
    raf = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const snapshot = useRef<Snapshot | null>(null),
    [motion, setMotion] = useState(idle),
    [gain, setGain] = useState(0),
    [pulse, setPulse] = useState(0);
  const frame = useCallback(function advance(now: number) {
    raf.current = 0;
    const c = clock.current,
      hits = c.step(now),
      s = snapshot.current;
    // Ledger is updated by the bridge, not this clock. Sound, gain and contact share a frame.
    if (hits && s) {
      if (s.prefs.sound) playKnock(s.prefs.volume, s.combo);
      setPulse((v) => v + 1);
      setGain((v) => v + hits);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setGain(0), 590);
    }
    const { draw, impact } = c;
    setMotion((m) =>
      m.draw === draw && m.impact === impact ? m : { draw, impact },
    );
    if (c.awake) raf.current = requestAnimationFrame(advance);
  }, []);
  const hit = useCallback(
    (s: Snapshot, hits: number) => {
      snapshot.current = s;
      clock.current.push(hits, performance.now());
      if (!raf.current) raf.current = requestAnimationFrame(frame);
    },
    [frame],
  );
  const reset = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    clearTimeout(timer.current);
    const c = new StrokeClock();
    c.reduced = clock.current.reduced;
    clock.current = c;
    snapshot.current = null;
    setMotion(idle);
    setGain(0);
    setPulse(0);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      clock.current.reduced = reducedPreference || mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [reducedPreference]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      clearTimeout(timer.current);
    },
    [],
  );
  return { motion, pulse, gain, hit, reset };
}
