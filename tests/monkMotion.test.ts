import { test } from "node:test";
import assert from "node:assert/strict";
import {
  monkPose,
  sub,
  length,
  dot,
  scale,
  upper,
  lower,
  shoulder,
  FISH,
  FISH_RADIUS,
  contact,
  R,
  HANDLE,
  TAIL,
  dockAxis,
  dockCenter,
  StrokeClock,
} from "../src/monkMotion.ts";
import type { P } from "../src/monkMotion.ts";
const near = (n: number, expected: number, ep = 1e-8) =>
  assert.ok(Math.abs(n - expected) < ep, `${n} != ${expected}`);
const dist = (a: P, b: P) => length(sub(a, b));
test("fixed sleeve and mallet lengths through reach, draw, lift, impact and reversed storage", () => {
  for (let i = 0; i <= 400; i++)
    for (const [t, k] of [
      [i / 400, 0],
      [1, i / 400],
    ]) {
      const p = monkPose(t, k);
      near(dist(shoulder, p.elbow), upper);
      near(dist(p.elbow, p.wrist), lower);
      near(dist(p.head, p.tail), HANDLE + TAIL);
      assert.ok(p.elbow[1] < shoulder[1]);
      if (t >= 0.31) {
        near(dist(p.hand, p.loc), 0);
        near(p.grip, 1);
      }
    }
});
test("the ferrule accepts the tail on its own axis; no rotation occurs until fully clear", () => {
  const a = monkPose(0);
  near(dot(sub(dockCenter, a.tail), dockAxis), 0.037);
  for (let i = 0; i <= 100; i++) {
    const p = monkPose((0.62 * i) / 100);
    const offset = sub(p.tail, a.tail);
    near(length(sub(offset, scale(dockAxis, dot(offset, dockAxis)))), 0);
    near(p.angle, a.angle);
    if ((i / 100) * 0.62 <= 0.31) near(dist(p.head, a.head), 0);
  }
  assert.ok(dot(sub(monkPose(0.62).tail, dockCenter), dockAxis) > 0.15);
  for (const b of [0.19, 0.24, 0.31, 0.62, 1])
    assert.ok(dist(monkPose(b - 1e-7).hand, monkPose(b + 1e-7).hand) < 0.00001);
});
test("mallet head touches crown at contact without passing through it at any phase", () => {
  near(dist(monkPose(1, 1).head, contact), 0);
  near(contact[1] - R, FISH[1] + FISH_RADIUS[1]);
  for (let i = 0; i <= 200; i++) {
    const p = monkPose(1, i / 200);
    assert.ok(p.head[1] - R >= FISH[1] + FISH_RADIUS[1] - 1e-9);
    const d = monkPose(i / 200);
    assert.ok(d.head[1] - R > FISH[1] + FISH_RADIUS[1]);
  }
  assert.ok(monkPose(1, 0).head[1] - contact[1] > 0.4);
});
test("impact pulse fires only on exact rendered contact; bursts preserve all counts and eventually park", () => {
  const clock = new StrokeClock();
  let count = 0;
  const contacts: number[] = [];
  for (let t = 0; t < 2900; t += 10) {
    if ([0, 40, 80, 790, 810, 990].includes(t)) clock.push(1, t);
    const hits = clock.step(t);
    if (hits) {
      near(clock.impact, 1);
      near(clock.draw, 1);
      contacts.push(t);
      count += hits;
    }
  }
  assert.equal(count, 6);
  assert.ok(contacts.length >= 2);
  assert.ok(contacts[0] >= 680 + 104);
  assert.equal(clock.awake, false);
});
test("return reverses from the actual hand position, never snaps on a new input", () => {
  const c = new StrokeClock();
  c.push(1, 0);
  for (let t = 0; t < 1320; t += 10) c.step(t);
  assert.ok(c.draw > 0 && c.draw < 1);
  const before = c.draw;
  c.push(2, 1320);
  let sounded = 0;
  for (let t = 1320; t < 2500; t += 10) {
    sounded += c.step(t);
    if (t === 1320) assert.ok(c.draw >= before && c.draw - before < 0.02);
  }
  assert.equal(sounded, 2);
});
test("reduced motion emits one feedback for all pending hits without moving or leaving a timer running", () => {
  const c = new StrokeClock();
  c.push(3, 0);
  c.step(144);
  c.reduced = true;
  assert.equal(c.step(160), 3);
  assert.equal(c.awake, false);
  c.push(1, 8000);
  assert.equal(c.step(8016), 1);
  assert.equal(c.draw, 0);
  assert.equal(c.impact, 0);
  assert.equal(c.step(9000), 0);
});
