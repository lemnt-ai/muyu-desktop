import type { P } from "./monkMotion";

/** Sculpted rounded-square head and its corresponding analytic face surface. */
export const HEAD_EXPONENT = 2.85;
export const FACE_HEIGHT = 0.55;
export const headRadiusX = (y: number) =>
  0.602 * (1 + 0.038 * y - 0.14 * Math.max(0, -y) ** 2);
export const headRadiusZ = (y: number) => 0.49 * (1 + 0.032 * y);
const pow = (x: number) => Math.sign(x) * Math.abs(x) ** (2 / HEAD_EXPONENT);

/** Parameterize the same superellipse from unit-sphere vertices at every angle. */
export function headPoint(x: number, y: number, z: number): P {
  const h = pow(y);
  return [pow(x) * headRadiusX(h), h * FACE_HEIGHT, pow(z) * headRadiusZ(h)];
}

/** Conforms painted features to the front of the sculpt, including side views. */
export function facePoint(x: number, y: number, offset = 0.004): P {
  const h = y / FACE_HEIGHT;
  const z =
    headRadiusZ(h) *
    Math.max(
      0,
      1 -
        Math.abs(x / headRadiusX(h)) ** HEAD_EXPONENT -
        Math.abs(h) ** HEAD_EXPONENT,
    ) **
      (1 / HEAD_EXPONENT);
  return [x, y, z + offset];
}
