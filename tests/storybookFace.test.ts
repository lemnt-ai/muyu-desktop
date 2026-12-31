import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HEAD_EXPONENT,
  FACE_HEIGHT,
  facePoint,
  headPoint,
  headRadiusX,
  headRadiusZ,
} from "../src/storybookFace.ts";

function assertSurface([x, y, z]: readonly [number, number, number]) {
  const h = y / FACE_HEIGHT;
  const eq =
    Math.abs(x / headRadiusX(h)) ** HEAD_EXPONENT +
    Math.abs(z / headRadiusZ(h)) ** HEAD_EXPONENT +
    Math.abs(h) ** HEAD_EXPONENT;
  assert.ok(Math.abs(eq - 1) < 1e-8, `off sculpt: ${eq}`);
}

test("rounded-square head has a continuous volumetric surface and tapered chin", () => {
  assert.ok(headRadiusX(-0.8) < headRadiusX(0.8));
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30) * Math.PI;
    for (let j = 0; j < 64; j++) {
      const b = (j / 64) * Math.PI * 2;
      assertSurface(
        headPoint(
          Math.sin(a) * Math.cos(b),
          Math.cos(a),
          Math.sin(a) * Math.sin(b),
        ),
      );
    }
  }
});

test("eyes, pupils and painted cheeks remain on the curved head and never cross its rim", () => {
  for (const side of [-1, 1]) {
    const x = side * 0.205;
    for (const [cx, cy, rx, ry] of [
      [x, 0.027, 0.148, 0.146],
      [x - 0.042, -0.018, 0.068, 0.091],
      [side * 0.315, -0.169, 0.081, 0.036],
    ]) {
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * Math.PI * 2;
        const p = facePoint(cx + rx * Math.cos(t), cy + ry * Math.sin(t), 0);
        assert.ok(p[2] > 0.2);
        assertSurface(p);
      }
    }
  }
});
