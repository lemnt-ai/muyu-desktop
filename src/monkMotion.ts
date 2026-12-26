export type Point = { x: number; y: number };
export type Grip = Point & { angle: number };
export type MonkPose = { hand: Point; mallet: Grip; holding: boolean };

export const DRAW_MS = 520;
export const GRASP_AT = .25;
export const PULL_AT = .66;
export const SHOULDER: Point = { x: 144, y: 88 };
export const UPPER_ARM_LENGTH = 28;
export const FOREARM_LENGTH = 32;
export const MALLET_HEAD_OFFSET = 41;
const rest: Point = { x: 141, y: 140 };
const stored: Grip = { x: 108, y: 130, angle: 0 };
const pulled: Grip = { x: 159, y: 130, angle: 0 };
const ready: Grip = { x: 127, y: 102, angle: 48 };
const contact: Grip = { x: 122, y: 108, angle: 18 };

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, n: number) => a + (b - a) * n;
function mixPoint(a: Point, b: Point, t: number): Point {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) };
}
function mixGrip(a: Grip, b: Grip, t: number): Grip {
  return { ...mixPoint(a, b, t), angle: mix(a.angle, b.angle, t) };
}

/** A continuous trajectory: reach, grasp, slide out, raise, tap.
 *  Running draw progress backwards returns the mallet without teleportation. */
export function monkPose(draw: number, impact = 0): MonkPose {
  const p = clamp(draw);
  if (p < GRASP_AT) return { hand: mixPoint(rest, stored, smooth(p / GRASP_AT)), mallet: stored, holding: false };
  const grip = p < PULL_AT
    ? mixGrip(stored, pulled, smooth((p - GRASP_AT) / (PULL_AT - GRASP_AT)))
    : mixGrip(pulled, ready, smooth((p - PULL_AT) / (1 - PULL_AT)));
  const mallet = mixGrip(grip, contact, clamp(impact) * (p === 1 ? 1 : 0));
  return { hand: mallet, mallet, holding: true };
}

/** Solve the elbow from the hand and shoulder; upper/lower limbs keep fixed lengths. */
export function elbowFor(hand: Point): Point {
  const upper = UPPER_ARM_LENGTH, lower = FOREARM_LENGTH;
  const dx = hand.x - SHOULDER.x, dy = hand.y - SHOULDER.y;
  const actual = Math.hypot(dx, dy) || .001;
  const d = Math.min(upper + lower - .001, Math.max(Math.abs(upper - lower) + .001, actual));
  const ux = dx / actual, uy = dy / actual;
  const a = (upper * upper - lower * lower + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, upper * upper - a * a));
  // Select the inward/downward elbow branch, not the elbow lifted outside the shoulder.
  return { x: SHOULDER.x + ux * a + uy * h, y: SHOULDER.y + uy * a - ux * h };
}
