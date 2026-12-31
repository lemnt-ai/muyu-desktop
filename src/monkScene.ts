import * as T from "three";
import {
  FISH,
  FISH_RADIUS,
  R,
  HANDLE,
  TAIL,
  dockAxis,
  dockCenter,
  monkPose,
  shoulder,
  type Motion,
  type P,
} from "./monkMotion";
import { headPoint, facePoint as face } from "./storybookFace";

type Parent = T.Object3D;
type Mat = T.Material;
const v = (p: P) => new T.Vector3(...p),
  yAxis = new T.Vector3(0, 1, 0);
// Two flat lighting bands give the volumetric rig a drawn, storybook finish.
const gradient = new Uint8Array([190, 190, 190, 255, 255]);
function toonGradient() {
  const tex = new T.DataTexture(gradient, gradient.length, 1, T.RedFormat);
  tex.minFilter = tex.magFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
function toonMat(palette: string, gradientMap: T.Texture, stroke?: string) {
  const material = new T.MeshToonMaterial({ color: palette, gradientMap });
  material.userData.stroke = stroke;
  return material;
}
const flat = (c: string) => new T.MeshBasicMaterial({ color: c });
/** Back-facing shell draws a normal-extruded contour in view space. Thus all
 *  3D angles, detached props and animated joints use the same real geometry. */
function outline(o: T.Mesh, tint: string, width = 0.011) {
  const material = new T.ShaderMaterial({
    uniforms: { ink: { value: new T.Color(tint) }, width: { value: width } },
    vertexShader: `
      uniform float width;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        p.xyz += normalize(normalMatrix * normal) * width;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 ink;
      void main() {
        gl_FragColor = vec4(ink, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: T.BackSide,
  });
  const shell = new T.Mesh(o.geometry, material);
  shell.renderOrder = -1;
  shell.frustumCulled = false;
  o.add(shell);
}
const tx = (o: Parent, p: P) => {
  o.position.set(...p);
  return o;
};
function group(p: Parent, at: P = [0, 0, 0]) {
  const g = new T.Group();
  tx(g, at);
  p.add(g);
  return g;
}
function mesh(p: Parent, geo: T.BufferGeometry, m: Mat, at: P = [0, 0, 0]) {
  const o = new T.Mesh(geo, m);
  tx(o, at);
  p.add(o);
  return o;
}
function oval(p: Parent, m: Mat, at: P, rad: P) {
  const o = mesh(p, new T.SphereGeometry(1, 36, 24), m, at);
  o.scale.set(...rad);
  return o;
}
function tube(p: Parent, m: Mat, points: P[], r: number) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(v)),
      Math.max(12, points.length * 4),
      r,
      8,
      false,
    ),
    m,
  );
}
function lathe(
  p: Parent,
  m: Mat,
  at: P,
  profile: readonly (readonly [number, number])[],
) {
  return mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      64,
    ),
    m,
    at,
  );
}
function orient(o: Parent, a: P, b: P) {
  tx(o, a);
  o.quaternion.setFromUnitVectors(yAxis, v(b).sub(v(a)).normalize());
}
/** Each link is built once to a fixed bone length, never stretched per frame. */
function sleeve(p: Parent, m: Mat, len: number, r: number, to: number) {
  return lathe(
    p,
    m,
    [0, 0, 0],
    [
      [0, -0.04],
      [r * 0.62, -0.032],
      [r, -0.002],
      [r * 1.04, len * 0.18],
      [to, len * 0.86],
      [to * 0.98, len],
      [0, len],
    ],
  );
}
/** A pair of real curved wood shells over a recessed core; the sound slot has depth. */
function shellPart(top: boolean) {
  const cols = 80,
    rows = 28,
    pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = (i / cols) * Math.PI * 2,
        front = Math.max(0, Math.sin(a));
      const ca = Math.cos(a),
        line = -0.12 + 0.19 * ca + 0.22 * ca * ca,
        bell = Math.exp(-((a - 0.81) ** 2) / 0.021),
        gap = 0.05 * front ** 1.5 + 0.123 * bell;
      const b = top
        ? line + gap + ((Math.PI / 2 - line - gap) * j) / rows
        : -Math.PI / 2 + ((Math.PI / 2 + line - gap) * j) / rows;
      pos.push(
        Math.cos(a) * Math.cos(b) * FISH_RADIUS[0],
        Math.sin(b) * FISH_RADIUS[1],
        Math.sin(a) * Math.cos(b) * FISH_RADIUS[2],
      );
      uv.push(i / cols, (b + Math.PI / 2) / Math.PI);
      if (j && i) {
        const n = j * (cols + 1) + i;
        idx.push(n - cols - 2, n - 1, n - cols - 1, n - 1, n, n - cols - 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function ring(p: Parent, m: Mat, at: P, r: number, wire: number) {
  return mesh(p, new T.TorusGeometry(r, wire, 10, 48), m, at);
}
// The thin translucent base ovals keep the pet grounded on any desktop color.
function contactShade(p: Parent, at: P, rx: number, rz: number) {
  const m = new T.MeshBasicMaterial({
    color: "#42576a",
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  });
  const q = mesh(p, new T.CircleGeometry(1, 64), m, at);
  q.scale.set(rx, rz, 1);
  q.rotation.x = -Math.PI / 2;
}
export function buildMonkScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 1.36, -1.36, 0.1, 20);
  const root = group(scene);
  scene.add(new T.AmbientLight(0xffffff, 0.56));
  const key = new T.DirectionalLight(0xffffff, 2.61);
  key.position.set(-2.9, 5.8, 4.0);
  scene.add(key);

  const gradientMap = toonGradient();
  const mat = (c: string, stroke?: string) => toonMat(c, gradientMap, stroke);
  const skin = flat("#FFD2AC");
  skin.userData.stroke = "#9C7060";
  const flesh = flat("#EFA584"),
    lip = flat("#74495A"),
    ink = flat("#493D53"),
    brow = flat("#8D654C");
  const jade = flat("#70BAC6");
  jade.userData.stroke = "#4B8694";
  const jadeDark = mat("#5397B1", "#4B8694"),
    sage = mat("#B8DFD6", "#58968F"),
    linen = mat("#FFE6B9"),
    sole = mat("#B66C5D", "#85534E"),
    blackwood = mat("#8B4A34"),
    tea = mat("#C17D46", "#8A563E"),
    gold = mat("#FFDDA0");
  const wood = mat("#F6A95D", "#995B3B");
  wood.side = T.DoubleSide;
  const pillow = mat("#A0D9C6", "#52998A"),
    border = mat("#DAF0E3");
  contactShade(scene, [0.27, 0.012, -0.12], 0.86, 0.57);
  contactShade(scene, [FISH[0], 0.013, FISH[2]], 0.55, 0.41);
  oval(root, pillow, [0.28, 0.159, -0.095], [0.735, 0.154, 0.473]);
  const hem = ring(root, border, [0.28, 0.15, -0.095], 1, 0.012);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(0.732, 0.472, 1);
  oval(root, jadeDark, [0.26, 0.383, -0.13], [0.625, 0.273, 0.409]);
  const thigh1 = oval(root, jade, [0.085, 0.374, 0.07], [0.37, 0.174, 0.202]);
  thigh1.rotation.z = -0.16;
  const thigh2 = oval(root, jade, [0.5, 0.374, 0.1], [0.34, 0.172, 0.2]);
  thigh2.rotation.z = 0.18;
  oval(root, sole, [0.47, 0.337, 0.257], [0.175, 0.078, 0.086]);
  oval(root, linen, [0.476, 0.358, 0.267], [0.16, 0.067, 0.08]);
  // Flared robe, turned on a pottery wheel silhouette.
  const torso = lathe(
    root,
    jade,
    [0.29, 0, -0.12],
    [
      [0, 0.34],
      [0.39, 0.35],
      [0.47, 0.45],
      [0.4, 0.65],
      [0.345, 0.9],
      [0.31, 1.12],
      [0.255, 1.23],
      [0.135, 1.28],
      [0, 1.28],
    ],
  );
  torso.scale.z = 0.8;
  oval(root, skin, [0.29, 1.26, -0.12], [0.195, 0.183, 0.162]);
  const kesa = flat("#FFC570"),
    kesaShadow = flat("#D99350");
  // Curved saffron kesa panel cut to the robe (not a flat badge).
  const pp: number[] = [],
    ii: number[] = [],
    ss = 22,
    rr = 28;
  const radius = (y: number) => {
    const a = [
      [0.36, 0.4],
      [0.45, 0.47],
      [0.65, 0.4],
      [0.9, 0.345],
      [1.12, 0.31],
      [1.23, 0.255],
      [1.275, 0.145],
    ];
    for (let i = 1; i < a.length; i++)
      if (y <= a[i][0]) {
        const t = (y - a[i - 1][0]) / (a[i][0] - a[i - 1][0]);
        return a[i - 1][1] + t * (a[i][1] - a[i - 1][1]);
      }
    return 0.145;
  };
  const robeP = (u: number, w: number, offset = 0): P => {
    const ang = -0.72 + u * 2.6,
      bot = 0.438 + 0.036 * Math.sin(u * Math.PI),
      top = 0.78 + 0.436 * u;
    const y = bot + (top - bot) * w,
      r = radius(y) + 0.026 + offset;
    return [0.29 + r * Math.sin(ang), y, -0.12 + r * 0.8 * Math.cos(ang)];
  };
  for (let j = 0; j <= rr; j++)
    for (let i = 0; i <= ss; i++) {
      pp.push(...robeP(i / ss, j / rr));
      if (i && j) {
        const n = j * (ss + 1) + i;
        ii.push(n - ss - 2, n - ss - 1, n, n - ss - 2, n, n - 1);
      }
    }
  const rg = new T.BufferGeometry();
  rg.setAttribute("position", new T.Float32BufferAttribute(pp, 3));
  rg.setIndex(ii);
  rg.computeVertexNormals();
  kesa.side = T.DoubleSide;
  mesh(root, rg, kesa);
  for (const w of [0.05, 1])
    tube(
      root,
      w === 1 ? linen : kesaShadow,
      Array.from({ length: 17 }, (_, i) => robeP(i / 16, w, 0.005)),
      w === 1 ? 0.013 : 0.005,
    );
  for (const u of [0.34, 0.71])
    tube(
      root,
      kesaShadow,
      Array.from({ length: 10 }, (_, i) => robeP(u, i / 10, 0.004)),
      0.005,
    );
  tube(
    root,
    linen,
    [
      [0.1, 1.231, 0.039],
      [0.18, 1.136, 0.124],
      [0.276, 1.075, 0.157],
      [0.404, 1.186, 0.075],
    ],
    0.026,
  );
  // A softly squared head with broad cheekbones and a tapered jaw.
  // All face markings hug its convex surface, not flat sprites pointed at the camera.
  const head = group(root, [0.292, 1.755, -0.1]);
  const headGeo = new T.SphereGeometry(1, 80, 60);
  const hp = headGeo.getAttribute("position");
  for (let i = 0; i < hp.count; i++)
    hp.setXYZ(i, ...headPoint(hp.getX(i), hp.getY(i), hp.getZ(i)));
  headGeo.computeVertexNormals();
  mesh(head, headGeo, skin);
  // One separate, smoothly curved patch gives the shaved scalp its warm apricot band.
  {
    const p: number[] = [],
      ix: number[] = [],
      cols = 80,
      rows = 24;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const phi = (i / cols) * 2 * Math.PI,
          front = Math.max(0, Math.sin(phi)),
          back = Math.max(0, -Math.sin(phi));
        const theta = ((1.29 - 0.45 * front * front + 0.28 * back) * j) / rows;
        const pt = headPoint(
          Math.sin(theta) * Math.cos(phi),
          Math.cos(theta),
          Math.sin(theta) * Math.sin(phi),
        );
        p.push(pt[0] * 1.006, pt[1] * 1.006, pt[2] * 1.006);
        if (i && j) {
          const n = j * (cols + 1) + i;
          ix.push(n - cols - 2, n - cols - 1, n - 1, n - 1, n - cols - 1, n);
        }
      }
    const scalpGeo = new T.BufferGeometry();
    scalpGeo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    scalpGeo.setIndex(ix);
    scalpGeo.computeVertexNormals();
    const scalp = flat("#F8C8A2");
    scalp.side = T.DoubleSide;
    mesh(head, scalpGeo, scalp);
  }
  function patch(
    m: Mat,
    x: number,
    y: number,
    rx: number,
    ry: number,
    offset: number,
    angle = 0,
  ) {
    const p: number[] = [],
      ix: number[] = [],
      cols = 40,
      rows = 8;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols) * 2 * Math.PI,
          u = (rx * Math.cos(a) * j) / rows,
          w = (ry * Math.sin(a) * j) / rows;
        p.push(
          ...face(
            x + u * Math.cos(angle) - w * Math.sin(angle),
            y + u * Math.sin(angle) + w * Math.cos(angle),
            offset,
          ),
        );
        if (i && j) {
          const n = j * (cols + 1) + i;
          ix.push(n - cols - 2, n - 1, n - cols - 1, n - 1, n, n - cols - 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return mesh(head, g, m);
  }
  const eyeWhite = flat("#FFF9EE"),
    cheek = flat("#F3A990"),
    shine = flat("#FFFFFF");
  for (const sign of [-1, 1]) {
    const ear = oval(
      head,
      skin,
      [sign * 0.586, -0.066, -0.005],
      [0.109, 0.143, 0.102],
    );
    ear.rotation.z = -sign * 0.13;
    const earInner = oval(
      head,
      flesh,
      [sign * 0.631, -0.06, 0.079],
      [0.043, 0.079, 0.021],
    );
    earInner.rotation.z = -sign * 0.13;
    const x = sign * 0.205;
    patch(ink, x, 0.027, 0.148, 0.146, 0.005, sign * -0.045);
    patch(eyeWhite, x, 0.027, 0.136, 0.134, 0.009, sign * -0.045);
    patch(ink, x - 0.042, -0.018, 0.068, 0.091, 0.013);
    patch(shine, x - 0.055, 0.018, 0.018, 0.024, 0.016);
    const eyebrow: P[] = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      eyebrow.push(
        face(
          x - 0.082 + 0.164 * f,
          0.218 + 0.041 * Math.sin(f * Math.PI) + sign * 0.018 * (f - 0.5),
          0.009,
        ),
      );
    }
    tube(head, brow, eyebrow, 0.013);
    for (const end of [eyebrow[0], eyebrow[14]])
      oval(head, brow, end, [0.013, 0.013, 0.013]);
    patch(cheek, sign * 0.315, -0.169, 0.081, 0.036, 0.005, sign * 0.11);
  }
  // Rounded tiny button nose and open, gentle smile.
  patch(flat("#DB9A76"), -0.028, -0.126, 0.061, 0.041, 0.008, -0.1);
  patch(flat("#F1B98F"), -0.036, -0.117, 0.043, 0.031, 0.011, -0.1);
  const smile: P[] = [];
  for (let i = 0; i <= 16; i++) {
    const f = i / 16;
    smile.push(
      face(
        -0.088 + 0.17 * f,
        -0.237 - 0.034 * Math.sin(f * Math.PI) + 0.005 * f,
        0.008,
      ),
    );
  }
  tube(head, lip, smile, 0.012);
  for (const end of [smile[0], smile[16]])
    oval(head, lip, end, [0.0115, 0.0115, 0.0115]);
  // The supporting hand rests in the lap, thumb over the beads.
  oval(root, jade, shoulder, [0.129, 0.125, 0.128]);
  oval(root, jade, [0.584, 1.09, -0.12], [0.139, 0.14, 0.137]);
  const sl = sleeve(root, jade, 0.393, 0.141, 0.135);
  orient(sl, [0.584, 1.09, -0.12], [0.695, 0.739, 0.014]);
  const sf = sleeve(root, jade, 0.297, 0.137, 0.103);
  orient(sf, [0.695, 0.739, 0.014], [0.48, 0.674, 0.201]);
  oval(root, skin, [0.45, 0.664, 0.231], [0.112, 0.066, 0.081]);
  const thumb = oval(root, skin, [0.419, 0.712, 0.258], [0.067, 0.03, 0.043]);
  thumb.rotation.z = -0.22;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    oval(
      root,
      tea,
      [
        0.507 + Math.cos(a) * 0.065,
        0.605 + Math.sin(a) * 0.096,
        0.266 + Math.cos(a) * 0.017,
      ],
      [0.021, 0.023, 0.021],
    );
  }
  tube(
    root,
    gold,
    [
      [0.491, 0.536, 0.275],
      [0.49, 0.503, 0.273],
      [0.479, 0.481, 0.281],
    ],
    0.009,
  );
  // The instrument is its own sculpture: shell, resonating interior and adjacent fitted ferrule.
  oval(
    root,
    mat("#F19285", "#B76C69"),
    [FISH[0], 0.126, FISH[2]],
    [0.455, 0.096, 0.316],
  );
  oval(
    root,
    mat("#D77970", "#B76C69"),
    [FISH[0], 0.107, FISH[2]],
    [0.45, 0.055, 0.314],
  );
  oval(root, blackwood, FISH, [
    FISH_RADIUS[0] * 0.988,
    FISH_RADIUS[1] * 0.85,
    FISH_RADIUS[2] * 0.929,
  ]);
  for (const top of [true, false]) mesh(root, shellPart(top), wood, FISH);
  // Incised sweeping gills and a small eye distinguish a mokugyo from a plain split block.
  const onWood = (a: number, b: number, out = 0.003): P => [
    FISH[0] + (FISH_RADIUS[0] + out) * Math.cos(a) * Math.cos(b),
    FISH[1] + (FISH_RADIUS[1] + out) * Math.sin(b),
    FISH[2] + (FISH_RADIUS[2] + out) * Math.sin(a) * Math.cos(b),
  ];
  const glaze = flat("#A96342"),
    gleam = flat("#FFD099");
  for (let i = 0; i < 3; i++) {
    const pts: P[] = [];
    for (let j = 0; j <= 14; j++) {
      const t = j / 14;
      pts.push(
        onWood(
          1.78 + i * 0.19 + t * 0.3,
          0.12 + 0.36 * t + 0.049 * Math.sin(t * Math.PI),
        ),
      );
    }
    tube(root, i === 1 ? gleam : glaze, pts, 0.0045);
  }
  const eye = oval(root, glaze, onWood(0.81, 0.36), [0.042, 0.038, 0.018]);
  eye.rotation.y = 0.7;
  const bead = oval(
    root,
    blackwood,
    onWood(0.81, 0.36, 0.01),
    [0.022, 0.023, 0.012],
  );
  bead.rotation.y = 0.7;
  const sparkle = oval(
    root,
    flat("#FFD9A5"),
    onWood(0.82, 0.4, 0.023),
    [0.009, 0.011, 0.007],
  );
  sparkle.rotation.y = 0.7;
  const foot = oval(
    root,
    wood,
    [dockCenter[0] - 0.038, 0.41, dockCenter[2]],
    [0.137, 0.17, 0.12],
  );
  foot.rotation.z = -0.16;
  const socket = group(root, dockCenter);
  socket.quaternion.setFromUnitVectors(yAxis, v(dockAxis));
  lathe(
    socket,
    wood,
    [0, 0, 0],
    [
      [0.047, -0.123],
      [0.064, -0.13],
      [0.079, -0.073],
      [0.077, 0],
      [0.069, 0.009],
      [0.043, 0.009],
      [0.043, -0.123],
    ],
  );
  lathe(
    socket,
    blackwood,
    [0, 0, 0],
    [
      [0, -0.08],
      [0.044, -0.08],
      [0.044, 0.002],
    ],
  );
  const socketTrim = ring(socket, gold, [0, 0.004, 0], 0.062, 0.005);
  socketTrim.rotation.x = Math.PI / 2;
  const upperArm = sleeve(root, jade, 0.398, 0.119, 0.122),
    fore = sleeve(root, jade, 0.408 * 0.895, 0.122, 0.105);
  const elbowRound = oval(root, jade, [0, 0, 0], [0.122, 0.122, 0.122]);
  const cuff = lathe(
    fore,
    sage,
    [0, 0, 0],
    [
      [0.096, 0.321],
      [0.108, 0.33],
      [0.106, 0.36],
      [0.099, 0.369],
      [0.077, 0.37],
      [0.077, 0.32],
    ],
  );
  const wrist = oval(root, skin, [0, 0, 0], [0.065, 0.065, 0.085]);
  const beater = group(root);
  function shaft(m: Mat, profile: readonly (readonly [number, number])[]) {
    const o = lathe(beater, m, [0, 0, 0], profile);
    o.rotation.z = Math.PI / 2;
    return o;
  }
  shaft(tea, [
    [0, -TAIL],
    [0.025, -TAIL + 0.007],
    [0.029, -TAIL + 0.022],
    [0.024, -0.08],
    [0.024, 0.29],
    [0.031, 0.392],
    [0.033, 0.427],
    [0, 0.431],
  ]);
  for (const x of [-0.159, 0.365, 0.379])
    shaft(gold, [
      [0.025, x],
      [0.031, x + 0.001],
      [0.031, x + 0.01],
      [0.025, x + 0.011],
    ]);
  oval(beater, wood, [-HANDLE, 0, 0], [R, R, R]);
  const hand = group(root);
  // A single rigid palm and rounded knuckle pad, with shallow finger seams and opposing thumb.
  // The shaft runs along local X; all of these anchors stay in the same palm space.
  oval(hand, skin, [0.007, -0.008, -0.043], [0.085, 0.066, 0.052]);
  const curl = group(hand, [0.002, -0.036, 0.004]);
  oval(curl, skin, [0, 0.009, 0.02], [0.077, 0.048, 0.045]);
  const seam = flat("#BC8069");
  for (const x of [-0.034, 0.002, 0.036])
    tube(
      curl,
      seam,
      [
        [x, -0.014, 0.058],
        [x + 0.002, -0.003, 0.063],
        [x + 0.003, 0.006, 0.064],
      ],
      0.0022,
    );
  const gripThumb = group(hand, [0.044, 0.022, -0.016]);
  const thumbMesh = oval(
    gripThumb,
    skin,
    [-0.029, 0.006, 0.039],
    [0.057, 0.032, 0.032],
  );
  thumbMesh.rotation.z = 0.25;
  const fingers = oval(
    hand,
    skin,
    [0.035, -0.038, -0.011],
    [0.054, 0.046, 0.047],
  );
  fingers.rotation.x = 0.18;
  const echo = new T.MeshBasicMaterial({
    color: 0xf9d58e,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const halo = ring(
    root,
    echo,
    [FISH[0], FISH[1] + FISH_RADIUS[1] + 0.007, FISH[2]],
    0.162,
    0.009,
  );
  halo.rotation.x = -Math.PI / 2;
  const impactArt = group(root, [
    FISH[0],
    FISH[1] + FISH_RADIUS[1] + 0.1,
    FISH[2],
  ]);
  const impactPaint = new T.MeshBasicMaterial({
    color: "#F7C760",
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (const [x, y, a] of [
    [-0.2, 0.05, 50],
    [0.17, 0.06, -46],
    [-0.12, 0.15, 19],
  ]) {
    const ray = group(impactArt, [x, y, 0.055]);
    ray.rotation.z = (a * Math.PI) / 180;
    const pts: P[] = [
      [0, 0, 0],
      [0, 0.042, 0],
      [0.001, 0.074, 0],
    ];
    tube(ray, impactPaint, pts, 0.01);
  }
  // Attach contour shells only to major forms. Fine details such as the
  // finger seams, painted eyebrows, beads and shaft bands need no extra tracing.
  const contours: T.Mesh[] = [];
  root.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      o.material instanceof T.Material &&
      o.material.userData.stroke
    ) {
      o.geometry.computeBoundingBox();
      const size =
        o.geometry.boundingBox?.getSize(new T.Vector3()) ?? new T.Vector3();
      size.multiply(o.scale);
      if (size.length() > 0.17) contours.push(o);
    }
  });
  for (const o of contours) {
    const m = o.material as T.Material;
    let w = 0.009;
    if (m === skin) w = o.parent === head ? 0.01 : 0.0045;
    if (m === tea) w = 0.005;
    outline(o, m.userData.stroke, w);
  }
  let latest: Motion = { draw: 0, impact: 0 },
    yaw = -0.12;
  function cameraAt() {
    const target = new T.Vector3(-0.021, 1.205, 0.13);
    camera.position.set(
      target.x + Math.sin(yaw) * 6,
      2.29,
      target.z + Math.cos(yaw) * 6,
    );
    camera.lookAt(target);
  }
  cameraAt();
  function pose(m: Motion) {
    latest = m;
    const p = monkPose(m.draw, m.impact);
    orient(upperArm, shoulder, p.elbow);
    orient(fore, p.elbow, p.wrist);
    tx(elbowRound, p.elbow);
    tx(wrist, p.wrist);
    tx(beater, p.loc);
    beater.rotation.z = -p.angle;
    tx(hand, p.hand);
    hand.rotation.z = -p.handAngle;
    curl.rotation.x = (1 - p.grip) * 0.46;
    gripThumb.rotation.x = -(1 - p.grip) * 0.44;
    head.rotation.order = "YXZ";
    head.rotation.set(
      0.047 + 0.033 * m.draw + 0.026 * m.impact,
      -0.215 - 0.058 * m.draw,
      -0.047,
    );
    impactArt.visible = m.impact > 0.7;
    impactPaint.opacity = (m.impact - 0.7) / 0.3;
    impactArt.scale.setScalar(0.84 + 0.16 * m.impact);
    halo.visible = m.impact > 0.58;
    echo.opacity = (m.impact - 0.58) * 0.63;
    halo.scale.setScalar(0.85 + 0.3 * m.impact);
    renderer.render(scene, camera);
  }
  function resize(width: number, height: number) {
    if (width < 1 || height < 1) return;
    const aspect = width / height,
      half = Math.max(1.33, 1.36 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    pose(latest);
  }
  function dispose() {
    const mats = new Set<T.Material>(),
      geos = new Set<T.BufferGeometry>(),
      textures = new Set<T.Texture>();
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        geos.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          mats.add(m);
      }
    });
    mats.forEach((m) => {
      for (const t of Object.values(m))
        if (t instanceof T.Texture) textures.add(t);
      m.dispose();
    });
    textures.forEach((t) => t.dispose());
    geos.forEach((g) => g.dispose());
    renderer.dispose();
  }
  return {
    pose,
    resize,
    dispose,
    view(angle: number) {
      yaw = angle;
      cameraAt();
      pose(latest);
    },
  };
}
