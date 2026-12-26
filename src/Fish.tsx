import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MALLET_DRAW_MS } from './useMalletFeedback';

// Both objects use the approved raster sheet. Clipping each half keeps the
// original artwork and alpha while giving the mallet its own articulated pivot.
const art = new URL('./assets/muyu-wood.webp', import.meta.url).href;

const storedPose = 'translate(-124px,85px) rotate(-124deg)';
const readyPose = 'translate(0px,0px) rotate(0deg)';
const drawFrames: Keyframe[] = [
  { transform: storedPose, offset: 0, easing: 'ease-in-out' },
  // First slide the shaft out along the horizontal resonance slot.
  { transform: 'translate(-64px,85px) rotate(-124deg)', offset: .43, easing: 'ease-in-out' },
  // Then turn it up into the striking posture.
  { transform: readyPose, offset: 1 },
];

type Props = { pulse: number; combo: number; active: boolean; cycle: number; reducedMotion: boolean; onDrawn: () => void };

export function Fish({ pulse, combo, active, cycle, reducedMotion, onDrawn }: Props) {
  const pose = useRef<SVGGElement>(null);
  const motion = useRef<Animation | null>(null);
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduce = reducedMotion || systemReduced;
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setSystemReduced(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  useLayoutEffect(() => {
    const element = pose.current;
    if (!element || typeof element.animate !== 'function') return;
    const animation = element.animate(drawFrames, { duration: MALLET_DRAW_MS, fill: 'both' });
    animation.pause();
    animation.currentTime = 0;
    motion.current = animation;
    return () => { animation.cancel(); motion.current = null; };
  }, []);
  useLayoutEffect(() => {
    const animation = motion.current;
    if (!animation) {
      if (pose.current) pose.current.style.transform = active ? readyPose : storedPose;
      if (active) onDrawn();
      return;
    }
    const end = active ? MALLET_DRAW_MS : 0;
    const time = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
    // Reversing from the current time prevents a jump if typing resumes
    // while the mallet is being put away.
    animation.onfinish = active ? onDrawn : null;
    if (reduce || Math.abs(time - end) < .5) {
      animation.pause();
      animation.currentTime = end;
      if (active) onDrawn();
    } else {
      animation.pause();
      animation.currentTime = time;
      animation.playbackRate = active ? 1 : -1;
      animation.play();
    }
    return () => { animation.onfinish = null; };
  }, [active, cycle, reduce, onDrawn]);
  const impacted = pulse > 0;
  const inCombo = combo >= 3;
  return (
    <svg className="fish-art" viewBox="0 0 280 184" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="combo-aura">
          <stop offset="0" stopColor="#f9cc78" stopOpacity=".55" />
          <stop offset=".64" stopColor="#d98b42" stopOpacity=".22" />
          <stop offset="1" stopColor="#d98b42" stopOpacity="0" />
        </radialGradient>
      </defs>
      {inCombo && <ellipse cx="115" cy="87" rx="108" ry="83" fill="url(#combo-aura)" />}
      <g className={impacted ? 'fish-body impact' : 'fish-body'} key={'fish' + pulse}>
        <g transform="translate(9 -30) scale(.225)">
          <svg x="0" y="0" width="900" height="1024" viewBox="0 0 900 1024" overflow="hidden">
            <image href={art} width="1536" height="1024" />
          </svg>
        </g>
      </g>
      <g className="mallet-pose" ref={pose} data-active={active} data-motion={reduce ? 'reduced' : 'full'}>
        <g className={impacted ? 'mallet strike' : 'mallet'} key={'mallet' + pulse}>
          <g transform="translate(242 12) scale(-.13) translate(-1019 -787)">
            <svg x="900" y="0" width="636" height="1024" viewBox="900 0 636 1024" overflow="hidden">
              <image href={art} width="1536" height="1024" />
            </svg>
          </g>
        </g>
      </g>
      {impacted && <g className="impact-ring" key={'ring' + pulse} fill="none" stroke="#ffcf7f" strokeWidth="1.6">
        <circle cx="178" cy="59" r="13" />
        <circle cx="178" cy="59" r="19" strokeOpacity=".45" />
      </g>}
      {inCombo && <g className="sparkles" fill="#ffd38a">
        <path d="M27 66l2.5 7.5L37 76l-7.5 2.5L27 86l-2.5-7.5L17 76l7.5-2.5Z" />
        <path d="M232 97l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        <circle cx="49" cy="32" r="2.4" />
      </g>}
    </svg>
  );
}
