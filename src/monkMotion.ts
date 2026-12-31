/** World coordinates: Y up, +Z towards the observer; angles in radians. */
export type P = readonly [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const interp = (a: P, b: P, t: number): P => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: P, n: number): P => [a[0] * n, a[1] * n, a[2] * n];
export const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: P) => Math.sqrt(dot(a, a));
const norm = (a: P) => scale(a, 1 / (length(a) || 1));
export const FISH: P = [-0.78, 0.423, 0.53],
  FISH_RADIUS: P = [0.478, 0.334, 0.35];
export const R = 0.093,
  HANDLE = 0.47,
  TAIL = 0.195;
export const shoulder: P = [-0.024, 1.095, -0.102],
  upper = 0.398,
  lower = 0.408;
const rest: P = [0.012, 0.72, 0.24],
  stored: P = [-0.315, 0.734, 0.527],
  ready: P = [-0.238, 1.11, 0.51];
const deg = (n: number) => (n * Math.PI) / 180,
  dockAngle = deg(78),
  readyAngle = deg(51),
  tapAngle = deg(-20);
export const direction = (a: number): P => [-Math.cos(a), Math.sin(a), 0];
export const dockAxis = direction(dockAngle);
export const dockCenter = add(stored, scale(dockAxis, -TAIL + 0.037));
export const contact: P = [FISH[0], FISH[1] + FISH_RADIUS[1] + R, FISH[2]];
const tap = sub(contact, scale(direction(tapAngle), HANDLE));
const lifted = add(stored, scale(dockAxis, 0.205));
const wristOffset: P = [0.034, -0.012, -0.092];
/** Palm pivots around the bore, not the wrist. This transform is also used for the hand meshes. */
export function aroundShaft(v: P, angle: number): P {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]];
}
export function monkPose(draw: number, impact = 0) {
  const t = clamp(draw),
    k = t >= 1 ? clamp(impact) : 0;
  const reach = ease(t / 0.24),
    grip = ease((t - 0.19) / 0.12),
    slide = ease((t - 0.31) / 0.31),
    swing = ease((t - 0.62) / 0.38);
  const loc = interp(
    interp(interp(stored, lifted, slide), ready, swing),
    tap,
    k,
  );
  const angle = mix(mix(dockAngle, readyAngle, swing), tapAngle, k);
  const hand = interp(rest, loc, reach),
    handAngle = mix(deg(12), angle, reach);
  const wrist = add(hand, aroundShaft(wristOffset, handAngle));
  const v = norm(sub(wrist, shoulder)),
    d = length(sub(wrist, shoulder));
  // A fixed elbow pole in shoulder space removes the two possible IK solutions.
  const pole: P = [-0.71, -0.82, 0.12],
    normal = norm(sub(pole, scale(v, dot(pole, v))));
  const a = (upper * upper - lower * lower + d * d) / (2 * d),
    b = Math.sqrt(Math.max(0, upper * upper - a * a));
  const elbow = add(shoulder, add(scale(v, a), scale(normal, b)));
  return {
    loc,
    angle,
    grip,
    hand,
    handAngle,
    wrist,
    elbow,
    head: add(loc, scale(direction(angle), HANDLE)),
    tail: add(loc, scale(direction(angle), -TAIL)),
  };
}
export const DRAW = 680,
  RETURN = 720,
  DOWN = 104,
  UP = 184,
  REST = 1000;
export type Motion = { draw: number; impact: number };
export const idle: Motion = { draw: 0, impact: 0 };
/** One reversible clock gates every rendered contact and coalesces a burst, never the ledger. */
export class StrokeClock {
  draw = 0;
  impact = 0;
  pending = 0;
  prev: number | null = null;
  last = -Infinity;
  phase: "hold" | "down" | "up" = "hold";
  phaseAt = 0;
  reduced = false;
  push(hits: number, now: number) {
    if (hits <= 0) return;
    if (this.prev === null) this.prev = now;
    this.pending += hits;
    this.last = now;
  }
  get awake() {
    return this.pending > 0 || this.draw > 0 || this.phase !== "hold";
  }
  step(now: number) {
    const dt = Math.max(0, now - (this.prev ?? now));
    this.prev = now;
    let sounded = 0;
    if (this.reduced) {
      sounded = this.pending;
      this.pending = 0;
      this.draw = 0;
      this.impact = 0;
      this.phase = "hold";
      this.prev = null;
      return sounded;
    }
    const active =
      this.pending > 0 || this.phase !== "hold" || now - this.last < REST;
    this.draw = clamp(this.draw + (active ? dt / DRAW : -dt / RETURN));
    if (this.phase === "up") {
      const t = clamp((now - this.phaseAt) / UP);
      this.impact = (1 - t) ** 2 * (1 + 2 * t);
      if (t === 1) this.phase = "hold";
    }
    if (this.phase === "hold" && this.draw === 1 && this.pending) {
      this.phase = "down";
      this.phaseAt = now;
    }
    if (this.phase === "down") {
      const t = clamp((now - this.phaseAt) / DOWN);
      this.impact = t * t;
      if (t === 1) {
        this.phase = "up";
        this.phaseAt = now;
        sounded = this.pending;
        this.pending = 0;
      }
    }
    if (!this.awake) this.prev = null;
    return sounded;
  }
}
