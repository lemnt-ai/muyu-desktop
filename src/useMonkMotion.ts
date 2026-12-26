import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clamp, DRAW_MS } from './monkMotion';

export function useMonkMotion(active: boolean, cycle: number, pulse: number, reduced: boolean, onDrawn: () => void) {
  const [draw, setDraw] = useState(0);
  const [impact, setImpact] = useState(0);
  const drawRef = useRef(0);
  const impactRef = useRef(0);
  const lastPulse = useRef(pulse);
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduce = reduced || systemReduced;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setSystemReduced(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);

  useLayoutEffect(() => {
    let frame = 0;
    const end = active ? 1 : 0;
    const start = drawRef.current;
    const duration = Math.abs(end - start) * DRAW_MS;
    if (reduce || duration < .5) {
      drawRef.current = end;
      setDraw(end);
      if (active) onDrawn();
      return;
    }
    const started = performance.now();
    const advance = (now: number) => {
      const t = clamp((now - started) / duration);
      drawRef.current = t >= 1 ? end : start + (end - start) * t;
      setDraw(drawRef.current);
      if (t < 1) frame = requestAnimationFrame(advance);
      else if (active) onDrawn();
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [active, cycle, reduce, onDrawn]);

  useLayoutEffect(() => {
    let frame = 0;
    if (lastPulse.current === pulse || reduce || !active || pulse === 0) {
      lastPulse.current = pulse;
      if (!active || reduce) {
        impactRef.current = 0;
        setImpact(0);
      }
      return;
    }
    lastPulse.current = pulse;
    const from = impactRef.current;
    const down = Math.max(12, (1 - from) * 45);
    const up = 155;
    const started = performance.now();
    // A new strike continues from the current forearm angle, never jumps back.
    const advance = (now: number) => {
      const t = now - started;
      if (t <= down) {
        const easeIn = Math.pow(clamp(t / down), 1.5);
        impactRef.current = from + (1 - from) * easeIn;
      } else {
        impactRef.current = Math.pow(1 - clamp((t - down) / up), 1.7);
      }
      setImpact(impactRef.current);
      if (t < down + up) frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [pulse, active, reduce]);

  return { draw, impact, reduce };
}
