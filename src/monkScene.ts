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

type Parent = T.Object3D;
type Mat = T.Material;
const v = (p: P) => new T.Vector3(...p),
  yAxis = new T.Vector3(0, 1, 0);
const mat = (c: string, roughness = 0.78) =>
  new T.MeshStandardMaterial({ color: c, roughness });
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
  o.castShadow = true;
  o.receiveShadow = true;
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
function artWood() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b66f3c";
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 103; i++) {
    const y = i * 2.56;
    g.beginPath();
    for (let x = 0; x <= 512; x += 2) {
      const a = (x / 512) * Math.PI * 2;
      const h =
        y +
        Math.sin(a * 2 + y * 0.027) * 3.8 +
        Math.sin(a * 6 - y * 0.01) * 1.1 +
        Math.sin(a + y * 0.063) * 3;
      if (!x) g.moveTo(x, h);
      else g.lineTo(x, h);
    }
    g.strokeStyle =
      i % 7 === 0
        ? "rgba(99,47,22,.095)"
        : i % 3 === 0
          ? "rgba(255,211,150,.085)"
          : "rgba(117,63,32,.049)";
    g.lineWidth = i % 7 === 0 ? 1.65 : 0.8;
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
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
function contactShade(p: Parent, at: P, rx: number, rz: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d")!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "rgba(57,39,30,.38)");
  gradient.addColorStop(0.56, "rgba(57,39,30,.19)");
  gradient.addColorStop(1, "rgba(57,39,30,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const q = mesh(
    p,
    new T.PlaneGeometry(rx * 2, rz * 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    at,
  );
  q.rotation.x = -Math.PI / 2;
  q.castShadow = false;
  q.receiveShadow = false;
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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 1.36, -1.36, 0.1, 20);
  const root = group(scene),
    hemi = new T.HemisphereLight(0xfff5df, 0xc4b2a7, 2.2);
  scene.add(hemi);
  const key = new T.DirectionalLight(0xffe4bd, 2.85);
  key.position.set(-3.2, 6, 4.8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -2 });
  key.shadow.intensity = 0.22;
  key.shadow.radius = 3;
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.008;
  scene.add(key);
  const rim = new T.DirectionalLight(0xd9f4ef, 1.5);
  rim.position.set(2, 3, -3);
  scene.add(rim);
  const skin = mat("#e8b58c"),
    flesh = mat("#d99579"),
    lip = mat("#945f53"),
    ink = mat("#463732"),
    brow = mat("#705347");
  const jade = mat("#43746b"),
    jadeDark = mat("#315c57"),
    sage = mat("#759184"),
    apricot = mat("#cf8e42"),
    ochre = mat("#ae7037"),
    linen = mat("#e6c691"),
    copper = mat("#af854b"),
    sole = mat("#705746"),
    blackwood = mat("#4d2d22"),
    tea = mat("#85582f"),
    gold = mat("#cfaa64", 0.52);
  const woodTex = artWood(),
    wood = new T.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.48,
      side: T.DoubleSide,
    });
  const pillow = mat("#7d716a"),
    border = mat("#b09b7b");
  contactShade(scene, [0.27, 0.012, -0.12], 0.93, 0.61);
  contactShade(scene, [FISH[0], 0.013, FISH[2]], 0.62, 0.48);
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
  const kesa = mat("#dba454"),
    kesaShadow = mat("#b98548");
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
  for (const w of [0.05, 0.92, 1])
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
  const head = group(root, [0.292, 1.77, -0.1]);
  const headGeo = new T.SphereGeometry(1, 64, 40),
    hp = headGeo.getAttribute("position"),
    colors: number[] = [];
  const complexion = new T.Color("#e8b58c"),
    scalp = new T.Color("#aaa89a");
  for (let i = 0; i < hp.count; i++) {
    const y = hp.getY(i),
      x = hp.getX(i),
      z = hp.getZ(i);
    hp.setXYZ(
      i,
      x * 0.628 * (1 + 0.075 * y),
      y * 0.602,
      z * 0.529 * (1 + 0.035 * y),
    );
    const wash =
      Math.exp(-((Math.abs(x) - 0.52) ** 2) / 0.025 - (y + 0.27) ** 2 / 0.008) *
      Math.max(0, z);
    const shade = complexion
      .clone()
      .lerp(scalp, Math.min(0.84, Math.max(0, (y - 0.1) / 0.77)) * 0.9)
      .lerp(new T.Color("#e29c86"), wash * 0.91);
    colors.push(shade.r, shade.g, shade.b);
  }
  headGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  headGeo.computeVertexNormals();
  mesh(
    head,
    headGeo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.77 }),
  );
  const face = (x: number, y: number, o = 0.006): P => {
    const q = y / 0.602;
    const rz = 0.529 * (1 + 0.035 * q),
      rx = 0.628 * (1 + 0.075 * q);
    return [
      x,
      y,
      rz * Math.sqrt(Math.max(0.01, 1 - (x / rx) ** 2 - q * q)) + o,
    ];
  };
  for (const sign of [-1, 1]) {
    const ear = oval(
      head,
      skin,
      [sign * 0.591, -0.068, -0.011],
      [0.102, 0.167, 0.109],
    );
    ear.rotation.z = -sign * 0.16;
    oval(head, flesh, [sign * 0.633, -0.057, 0.064], [0.037, 0.087, 0.027]);
    const lid: P[] = [],
      eyeb: P[] = [];
    for (let i = 0; i <= 10; i++) {
      const f = i / 10,
        x = sign * (0.117 + f * 0.234);
      lid.push(
        face(x, -0.057 - 0.036 * Math.sin(f * Math.PI) + 0.007 * f, 0.009),
      );
      eyeb.push(
        face(
          sign * (0.137 + f * 0.166),
          0.055 + 0.042 * Math.sin(Math.PI * f) + 0.033 * f,
          0.009,
        ),
      );
    }
    tube(head, ink, lid, 0.0135);
    tube(head, brow, eyeb, 0.012);
    for (const x of [lid[0], lid[10]])
      oval(head, ink, x, [0.0135, 0.0135, 0.0135]);
    for (const x of [eyeb[0], eyeb[10]])
      oval(head, brow, x, [0.012, 0.012, 0.012]);
  }
  oval(head, skin, face(0, -0.13, -0.008), [0.055, 0.043, 0.043]);
  tube(
    head,
    lip,
    [
      face(-0.066, -0.224),
      face(-0.032, -0.235),
      face(0.006, -0.237),
      face(0.043, -0.232),
      face(0.064, -0.223),
    ],
    0.008,
  );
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
  oval(root, mat("#a25b49"), [FISH[0], 0.126, FISH[2]], [0.455, 0.096, 0.316]);
  oval(root, mat("#864835"), [FISH[0], 0.107, FISH[2]], [0.45, 0.055, 0.314]);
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
  const glaze = mat("#995d34"),
    gleam = mat("#cb8a51");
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
  const eye = oval(root, glaze, onWood(0.81, 0.193), [0.042, 0.038, 0.018]);
  eye.rotation.y = 0.7;
  const bead = oval(
    root,
    blackwood,
    onWood(0.81, 0.193, 0.01),
    [0.022, 0.023, 0.012],
  );
  bead.rotation.y = 0.7;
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
  cuff.receiveShadow = true;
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
  const seam = mat("#cb957b");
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
  halo.castShadow = false;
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
    halo.visible = m.impact > 0.58;
    echo.opacity = (m.impact - 0.58) * 0.63;
    halo.scale.setScalar(0.85 + 0.3 * m.impact);
    renderer.render(scene, camera);
  }
  function resize(width: number, height: number) {
    if (width < 1 || height < 1) return;
    const aspect = width / height,
      half = Math.max(1.285, 1.33 / aspect);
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
    key.shadow.dispose();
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
