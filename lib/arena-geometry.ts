import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Hall } from "./league";

// Survey coordinates on the architectural rendering, with the floor as the datum.
// The shifted lens keeps verticals straight on every side of the miniature.
export const photo = {
  width: 780,
  height: 416,
  cx: 518,
  cy: -145,
  focal: 760,
  eye: 13.2,
};
type XY = [number, number];
type Pier = [number, number, number]; // image x, floor y, crown y
type Point = T.Vector3;
export function floorPoint(u: number, v: number, height = 0) {
  const k = (photo.eye - height) / (v - photo.cy);
  return new T.Vector3((u - photo.cx) * k, height, -photo.focal * k);
}
function foot(p: XY | Pier) {
  return floorPoint(p[0], p[1]);
}
function crown(p: Pier) {
  return foot(p).setY(((p[1] - p[2]) * photo.eye) / (p[1] - photo.cy));
}

export const hallAnchors: Record<Hall, Point> = {
  Верх: floorPoint(594, 166),
  Низ: floorPoint(290, 206),
};

function surfaceTexture(kind: "stone" | "floor") {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!;
  let state = 7287;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const raster = ctx.createImageData(512, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const r = random(),
        i = (y * 512 + x) * 4;
      const grain = Math.sin(
        x * 0.94 + Math.sin(y / 37 + Math.sin(x / 15)) * 1.5,
      );
      const variation =
        kind === "floor"
          ? 7 * grain + 6 * Math.sin(x / 23) + r * 12
          : 5 * Math.sin(x / 37 + Math.sin(y / 65)) + (r - 0.5) * 22;
      const base = kind === "floor" ? [178, 129, 75] : [119, 113, 103];
      for (let j = 0; j < 3; j++) raster.data[i + j] = base[j] + variation;
      raster.data[i + 3] = 255;
    }
  ctx.putImageData(raster, 0, 0);
  if (kind === "stone") {
    ctx.strokeStyle = "rgba(42,37,31,.33)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(213,207,184,.29)";
    ctx.lineWidth = 1;
    ctx.strokeRect(2, 2, 509, 509);
    for (const x of [20, 492])
      for (const y of [18, 494]) {
        ctx.fillStyle = "#514e49";
        ctx.beginPath();
        ctx.arc(x, y, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  if (kind === "floor") {
    for (let i = 0; i < 32; i++) {
      const x = 16 * i,
        split = Math.floor(random() * 250);
      ctx.fillStyle = "rgba(255,240,201," + random() * 0.21 + ")";
      ctx.fillRect(x, 0, 15, 512);
      ctx.fillStyle = "rgba(82,52,22,.32)";
      ctx.fillRect(x, 0, 1, 512);
      for (const t of [split, split + 256]) ctx.fillRect(x, t, 16, 1);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// Reverse glazing reflects the same foliage visible through the original windows.
function windowTexture(artwork: HTMLImageElement) {
  const source = document.createElement("canvas");
  source.width = photo.width;
  source.height = photo.height;
  const context = source.getContext("2d")!;
  context.drawImage(artwork, 0, 0, source.width, source.height);
  const original = context.getImageData(0, 0, source.width, source.height).data;
  const pane = document.createElement("canvas");
  pane.width = pane.height = 128;
  const paint = pane.getContext("2d")!;
  const pixels = paint.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const u = x / 127,
        v = y / 127;
      const sx = Math.round(82 + 14 * u),
        sy = Math.round(198 - 11 * u + 23 * v);
      const si = (sy * source.width + sx) * 4,
        i = (y * 128 + x) * 4;
      const luminance =
        original[si] * 0.28 + original[si + 1] * 0.57 + original[si + 2] * 0.15;
      const sky = 24 * (1 - v);
      pixels.data[i] = 31 + sky + luminance * 0.29;
      pixels.data[i + 1] = 42 + sky + luminance * 0.31;
      pixels.data[i + 2] = 46 + sky + luminance * 0.32;
      pixels.data[i + 3] = 255;
    }
  paint.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(pane);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function makeArena(artwork: HTMLImageElement) {
  const outline: Point[] = [];
  const parts = new Map<T.Material, T.BufferGeometry[]>();
  const mat = (color: T.ColorRepresentation, map: T.Texture | null = null) =>
    new T.MeshLambertMaterial({ color, map, side: T.DoubleSide });
  const stoneMap = surfaceTexture("stone"),
    woodMap = surfaceTexture("floor");
  const concrete = mat(0xc4c2bd, stoneMap),
    edge = mat(0xdedbd1, stoneMap);
  const base = mat(0xa8a39e, stoneMap),
    dark = mat(0x343635),
    metal = mat(0x46443e);
  const wood = mat(0xc59965, woodMap),
    parquet = mat(0xffedd7, woodMap);
  const glass = mat(0xc3d2c8, windowTexture(artwork)),
    warmGlass = mat(0xb5a78c);
  const amber = mat(0xd7a464),
    green = mat(0x9eaf3b),
    cream = mat(0xeadcbd);
  const light = mat(0xffdc9b),
    orange = mat(0xcc5c32),
    door = mat(0x554a3c);
  const plant = mat(0x58722f),
    youngLeaf = mat(0x849942);
  const usedTextures = [stoneMap, woodMap, glass.map!];
  function put(
    geometry: T.BufferGeometry,
    material: T.Material,
    transform?: T.Matrix4,
  ) {
    let g = geometry;
    if (transform) g.applyMatrix4(transform);
    if (g.index) {
      g = geometry.toNonIndexed();
      geometry.dispose();
    }
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material)!.push(g);
  }
  const unitUp = new T.Vector3(0, 1, 0);
  const pose = (p: Point, q = new T.Quaternion()) =>
    new T.Matrix4().compose(p, q, new T.Vector3(1, 1, 1));
  function block(
    p: Point,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    yaw = 0,
  ) {
    put(
      new T.BoxGeometry(w, h, d),
      m,
      pose(p, new T.Quaternion().setFromAxisAngle(unitUp, yaw)),
    );
  }
  function rod(a: Point, b: Point, radius: number, m: T.Material, radial = 7) {
    const v = b.clone().sub(a);
    put(
      new T.CylinderGeometry(radius, radius, v.length(), radial),
      m,
      pose(
        a.clone().lerp(b, 0.5),
        new T.Quaternion().setFromUnitVectors(unitUp, v.normalize()),
      ),
    );
  }
  function quad(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    m: T.Material,
    scale = 1,
  ) {
    const g = new T.BufferGeometry(),
      w = scale ? a.distanceTo(b) / scale : 1,
      h = scale ? a.distanceTo(d) / scale : 1;
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray()],
        3,
      ),
    );
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute([0, 0, w, 0, w, h, 0, h], 2),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    put(g, m);
  }
  const up = (p: Point, y: number) => p.clone().addScaledVector(unitUp, y);
  function deck(
    points: XY[],
    top: number,
    bottom: number,
    m: T.Material = concrete,
  ) {
    const a = points.map(foot),
      topPoints = a.map((p) => up(p, top)),
      bottomPoints = a.map((p) => up(p, bottom));
    outline.push(...topPoints, ...bottomPoints);
    const faces = T.ShapeUtils.triangulateShape(
      a.map((p) => new T.Vector2(p.x, p.z)),
      [],
    );
    const pos: number[] = [],
      uv: number[] = [];
    for (const f of faces)
      for (const i of f) {
        pos.push(...topPoints[i].toArray());
        uv.push(a[i].x / 1.85, a[i].z / 1.85);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    put(g, m);
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(
        bottomPoints[i],
        bottomPoints[j],
        topPoints[j],
        topPoints[i],
        m,
        2.2,
      );
    }
  }
  // Fractions are measured along a wall, so window and door reveals remain solid from the rear.
  function wall(a: Pier, b: Pier, thickness: number, windows = 0) {
    const af = foot(a),
      bf = foot(b),
      ac = crown(a),
      bc = crown(b);
    outline.push(af, bf, ac, bc);
    const side = new T.Vector3()
      .subVectors(bf, af)
      .cross(unitUp)
      .normalize()
      .multiplyScalar(thickness);
    function p(t: number, h: number, s = 0) {
      return af
        .clone()
        .lerp(bf, t)
        .lerp(ac.clone().lerp(bc, t), h)
        .addScaledVector(side, s);
    }
    function slab(
      t: number,
      u: number,
      h: number,
      k: number,
      m: T.Material,
      inset = 1,
    ) {
      const a = p(t, h),
        b = p(u, h),
        c = p(u, k),
        d = p(t, k);
      const e = p(t, h, inset),
        f = p(u, h, inset),
        g = p(u, k, inset),
        i = p(t, k, inset);
      quad(a, b, c, d, m, 1.8);
      quad(f, e, i, g, m, 1.8);
      quad(d, c, g, i, edge, 1.8);
      quad(e, f, b, a, m, 1.8);
      quad(a, d, i, e, m, 1.8);
      quad(b, f, g, c, m, 1.8);
    }
    if (!windows) {
      slab(0, 1, 0, 1, concrete);
      return;
    }
    slab(0, 1, 0, 0.21, concrete);
    slab(0, 1, 0.92, 1, concrete);
    for (let n = 0; n < windows; n++) {
      const lo = n / windows,
        hi = (n + 1) / windows;
      const gap = 0.075 / windows;
      slab(lo, lo + gap, 0.21, 0.92, concrete);
      slab(hi - gap, hi, 0.21, 0.92, concrete);
      const l = lo + gap,
        r = hi - gap;
      quad(
        p(l, 0.21, 0.46),
        p(r, 0.21, 0.46),
        p(r, 0.92, 0.46),
        p(l, 0.92, 0.46),
        glass,
        0,
      );
      for (const t of [l, (l + r) / 2, r])
        rod(p(t, 0.21, 0.45), p(t, 0.92, 0.45), 0.033, dark);
      for (const h of [0.22, 0.67, 0.9])
        rod(p(l, h, 0.45), p(r, h, 0.45), 0.036, dark);
    }
  }
  deck(
    [
      [21, 324],
      [174, 329],
      [174, 335],
      [309, 341],
      [310, 331],
      [407, 336],
      [474, 337],
      [631, 344],
      [724, 320],
      [764, 213],
      [667, 103],
      [449, 94],
      [444, 128],
      [206, 120],
      [38, 301],
    ],
    0,
    -0.74,
    base,
  );
  const courtAreas: Record<Hall, XY[]> = {
    Низ: [
      [61, 321],
      [217, 125],
      [460, 137],
      [389, 330],
    ],
    Верх: [
      [473, 250],
      [498, 101],
      [653, 108],
      [704, 223],
      [686, 251],
    ],
  };
  for (const area of Object.values(courtAreas))
    deck(area, 0.025, 0.004, parquet);

  // The two halls are staggered; the glazed lower entrance occupies the near right corner.
  wall([38, 320, 179], [207, 121, 42], 0.51, 5);
  wall([207, 121, 42], [484, 134, 55], 0.47);
  wall([445, 132, 53], [450, 97, 39], 0.42);
  wall([450, 97, 39], [665, 105, 48], 0.46);
  wall([665, 105, 48], [756, 227, 134], 0.43, 4);
  wall([756, 227, 134], [722, 320, 229], 0.45);
  wall([722, 320, 229], [699, 331, 228], 0.41);
  wall([417, 324, 241], [480, 135, 55], 0.43);
  wall([417, 324, 241], [484, 327, 244], 0.42);
  wall([484, 327, 244], [487, 311, 229], 0.28);

  function rearFacade(a: Pier, b: Pier, entry: number) {
    const left = foot(a),
      right = foot(b),
      tangent = right.clone().sub(left).normalize();
    const out = tangent.clone().cross(unitUp).normalize().multiplyScalar(-1);
    // The inside faces are at the traced rear wall. The exterior is on its far side.
    if (out.z > 0) out.negate();
    const pos = (t: number, h: number, over = 0.015) =>
      left
        .clone()
        .lerp(right, t)
        .addScaledVector(out, 0.49 + over)
        .setY(h);
    const height = (t: number) => crown(a).lerp(crown(b), t).y;
    const count = Math.round(left.distanceTo(right) / 1.65);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      rod(pos(t, 0.12), pos(t, height(t) - 0.1), 0.013, metal, 4);
    }
    for (const h of [0.3, 1.72])
      rod(pos(0.006, h), pos(0.994, h), 0.014, metal, 4);
    for (const t of [0.14, 0.84]) {
      const mid = pos(t, 2.42, 0.035),
        hw = tangent.clone().multiplyScalar(0.24);
      rod(mid.clone().sub(hw), mid.clone().add(hw), 0.059, dark);
      rod(
        mid.clone().sub(hw).addScaledVector(unitUp, -0.04),
        mid.clone().add(hw).addScaledVector(unitUp, -0.04),
        0.023,
        light,
      );
    }
    const span = 0.92 / left.distanceTo(right),
      lo = entry - span / 2,
      hi = entry + span / 2;
    quad(
      pos(lo, 0.05, 0.04),
      pos(hi, 0.05, 0.04),
      pos(hi, 2.08, 0.04),
      pos(lo, 2.08, 0.04),
      door,
    );
    for (const t of [lo, hi])
      rod(pos(t, 0.04, 0.06), pos(t, 2.08, 0.06), 0.044, metal);
    rod(pos(lo, 2.08, 0.06), pos(hi, 2.08, 0.06), 0.044, metal);
    quad(
      pos(lo + 0.008, 1.35, 0.06),
      pos(hi - 0.008, 1.35, 0.06),
      pos(hi - 0.008, 1.96, 0.06),
      pos(lo + 0.008, 1.96, 0.06),
      glass,
    );
    rod(pos(lo + 0.009, 0.98, 0.1), pos(hi - 0.009, 0.98, 0.1), 0.026, cream);
    for (const t of [0.23, 0.77]) {
      const gap = 0.36 / left.distanceTo(right);
      quad(
        pos(t - gap, 1.8, 0.04),
        pos(t + gap, 1.8, 0.04),
        pos(t + gap, 2.18, 0.04),
        pos(t - gap, 2.18, 0.04),
        dark,
      );
      for (let j = 0; j < 5; j++)
        rod(
          pos(t - gap, 1.84 + j * 0.069, 0.07),
          pos(t + gap, 1.84 + j * 0.069, 0.07),
          0.019,
          metal,
        );
    }
  }
  rearFacade([207, 121, 42], [484, 134, 55], 0.38);
  rearFacade([450, 97, 39], [665, 105, 48], 0.66);

  // Entrance transom, columns, window frames and recess.
  const porchA = foot([527, 330]),
    porchB = foot([700, 333]);
  const topA = crown([527, 330, 222]),
    topB = crown([700, 333, 227]);
  const lintelA = crown([527, 330, 248]),
    lintelB = crown([700, 333, 251]);
  const back = new T.Vector3(0, 0, -0.48);
  quad(lintelA, lintelB, topB, topA, concrete, 2);
  quad(topA, topB, topB.clone().add(back), topA.clone().add(back), edge, 2);
  quad(
    lintelB.clone().add(back),
    lintelA.clone().add(back),
    topA.clone().add(back),
    topB.clone().add(back),
    concrete,
    2,
  );
  quad(
    lintelA.clone().add(back),
    lintelB.clone().add(back),
    lintelB,
    lintelA,
    concrete,
    2,
  );
  for (const t of [0.032, 0.966]) {
    const b = porchA.clone().lerp(porchB, t),
      top = topA.clone().lerp(topB, t);
    block(b.clone().lerp(top, 0.5), 0.3, top.y, 0.55, concrete);
  }
  const doorA = foot([544, 316]),
    doorB = foot([687, 322]);
  const facade = (t: number, y: number) => up(doorA.clone().lerp(doorB, t), y);
  quad(
    facade(0, 0.02),
    facade(1, 0.02),
    facade(1, 2.65),
    facade(0, 2.65),
    warmGlass,
  );
  for (const t of [0, 0.11, 0.24, 0.39, 0.49, 0.59, 0.78, 1])
    rod(facade(t, 0.015), facade(t, 2.67), 0.041, dark);
  for (const y of [0.04, 1.8, 2.6])
    rod(facade(0, y), facade(1, y), 0.043, dark);
  for (const t of [0.225, 0.255, 0.375, 0.405])
    rod(
      facade(t, 0.72).add(new T.Vector3(0, 0, 0.065)),
      facade(t, 1.1).add(new T.Vector3(0, 0, 0.065)),
      0.017,
      cream,
    );

  function railing(start: XY, end: XY, h = 0.83) {
    const a = foot(start),
      b = foot(end),
      n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.16));
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n);
      rod(up(p, 0.02), up(p, h), 0.035, metal);
    }
    for (const y of [h * 0.58, h]) rod(up(a, y), up(b, y), 0.036, metal);
  }
  railing([64, 321], [93, 322]);
  railing([354, 334], [405, 336]);
  railing([383, 315], [438, 137], 0.72);
  railing([468, 207], [502, 103], 0.68);
  railing([488, 249], [528, 250], 0.67);
  // Street steps descend from the central landing, including sloped handrails.
  const a = foot([403, 335]),
    b = foot([468, 337]);
  for (let i = 0; i < 6; i++) {
    const aa = a.clone().add(new T.Vector3(0, -i * 0.116, i * 0.1)),
      bb = b.clone().add(new T.Vector3(0, -i * 0.116, i * 0.1));
    const tread = new T.Vector3(0, 0, 0.1),
      riser = new T.Vector3(0, -0.116, 0.1);
    outline.push(aa.clone().add(riser), bb.clone().add(riser));
    quad(aa, bb, bb.clone().add(tread), aa.clone().add(tread), edge, 1.8);
    quad(
      aa.clone().add(riser),
      bb.clone().add(riser),
      bb.clone().add(tread),
      aa.clone().add(tread),
      concrete,
      1.8,
    );
    if (i === 0 || i === 5)
      for (const p of [aa, bb]) rod(p, up(p, 0.75), 0.035, metal);
  }
  for (const p of [a, b])
    rod(up(p, 0.75), p.clone().add(new T.Vector3(0, 0.17, 0.5)), 0.044, metal);

  const equipment = {
    dark: dark.clone(),
    metal: metal.clone(),
    white: cream.clone(),
    rim: orange,
  };
  Object.values(equipment).forEach((m) => {
    m.userData.equipment = true;
  });
  equipment.white.emissive.setHex(0x535550);
  function hoop(
    u: number,
    v: number,
    rimX: number,
    rimY: number,
    boardCy: number,
    width: number,
    dir: number,
  ) {
    const base = floorPoint(u, v),
      scale = photo.eye / (v - photo.cy);
    const local = (x: number, y: number, z: number) =>
      base.clone().add(new T.Vector3(x, y, z));
    const factor = 1.34;
    block(local(0, 0.19, 0), width * scale * 0.54, 0.38, 0.53, equipment.dark);
    const neck = local(
      (rimX - u) * scale,
      (v - rimY) * scale * 0.94,
      dir * 0.57,
    );
    const elbow = local((rimX - u) * scale * 0.5, neck.y * 0.64, dir * 0.12);
    for (const x of [-0.17, 0.17])
      rod(local(x, 0.25, 0), elbow, 0.07, equipment.dark);
    const strut = neck.clone().sub(elbow);
    put(
      new T.BoxGeometry(0.22, strut.length(), 0.2),
      equipment.metal,
      pose(
        elbow.clone().lerp(neck, 0.5),
        new T.Quaternion().setFromUnitVectors(unitUp, strut.normalize()),
      ),
    );
    const atDepth = -neck.z / photo.focal;
    const mids = new T.Vector3(
      (rimX - photo.cx) * atDepth,
      photo.eye - (boardCy - photo.cy) * atDepth,
      neck.z,
    );
    const w = width * atDepth,
      h = w * 0.6;
    const panel = (x: number, y: number, z = 0) =>
      mids.clone().add(new T.Vector3(x, y, z));
    const glaze = mat(0xc0c9bc);
    glaze.transparent = true;
    glaze.opacity = 0.12;
    glaze.depthWrite = false;
    quad(
      panel(-w / 2, -h / 2),
      panel(w / 2, -h / 2),
      panel(w / 2, h / 2),
      panel(-w / 2, h / 2),
      glaze,
    );
    for (const sign of [-1, 1]) {
      rod(
        neck,
        panel(sign * w * 0.46, h * 0.46, -dir * 0.045),
        0.014,
        equipment.metal,
      );
      rod(
        panel((sign * w) / 2, -h / 2),
        panel((sign * w) / 2, h / 2),
        0.021,
        equipment.white,
      );
      rod(
        panel(-w / 2, (sign * h) / 2),
        panel(w / 2, (sign * h) / 2),
        sign < 0 ? 0.049 : 0.023,
        sign < 0 ? equipment.metal : equipment.white,
      );
      rod(
        panel(sign * w * 0.145, -h * 0.35),
        panel(sign * w * 0.145, -h * 0.015),
        0.013,
        equipment.white,
      );
    }
    for (const s of [-0.35, -0.015])
      rod(
        panel(-w * 0.145, h * s),
        panel(w * 0.145, h * s),
        0.012,
        equipment.white,
      );
    const rr = w * 0.135,
      ringAt = panel(0, -0.37 * h, dir * (rr + 0.045));
    put(
      new T.TorusGeometry(rr, 0.025, 6, 26),
      equipment.rim,
      pose(
        ringAt,
        new T.Quaternion().setFromAxisAngle(
          new T.Vector3(1, 0, 0),
          Math.PI / 2,
        ),
      ),
    );
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5;
      const at = (r: number, angle: number, y: number) =>
        ringAt
          .clone()
          .add(new T.Vector3(r * Math.cos(angle), y, r * Math.sin(angle)));
      for (const turn of [-0.38, 0.38])
        rod(
          at(rr, t, 0),
          at(rr * 0.57, t + turn, -rr * factor),
          0.009,
          equipment.white,
          4,
        );
    }
  }
  hoop(228, 332, 238, 259, 249, 46, -1);
  hoop(327, 138, 322, 103, 96, 34, 1);
  hoop(606, 247, 605, 194, 186, 41, -1);
  hoop(585, 111, 585, 80, 73, 30, 1);

  function seat(p: Point, yaw: number, length: number, single = false) {
    const local = (x: number, y: number, z: number) =>
      p.clone().add(new T.Vector3(x, y, z).applyAxisAngle(unitUp, yaw));
    for (const dz of [-length * 0.34, length * 0.34])
      block(local(0, 0.205, dz), 0.35, 0.41, 0.08, metal, yaw);
    block(local(0, 0.48, 0), 0.42, 0.1, length, wood, yaw);
    for (const y of [0.67, 0.8])
      block(local(-0.19, y, 0), 0.06, 0.085, length, wood, yaw);
    if (single)
      for (const z of [-0.26, 0.24]) {
        block(local(0.02, 0.56, z), 0.36, 0.08, 0.35, green, yaw);
        block(local(-0.13, 0.69, z), 0.065, 0.27, 0.34, green, yaw);
      }
  }
  function benches(a: XY, b: XY, count: number, face: number) {
    const start = foot(a),
      end = foot(b),
      dir = end.clone().sub(start);
    const yaw = Math.atan2(dir.x, dir.z) + face;
    for (let i = 0; i < count; i++)
      seat(
        start.clone().lerp(end, (i + 0.5) / count),
        yaw,
        (dir.length() / count) * 0.78,
        i % 2 === 0,
      );
  }
  benches([77, 309], [230, 118], 5, Math.PI);
  benches([711, 206], [665, 111], 3, 0);
  benches([388, 304], [438, 145], 4, 0);
  benches([473, 200], [500, 121], 3, Math.PI);
  seat(foot([671, 326]), Math.PI / 2, 0.93);
  const plantAt = foot([637, 326]);
  put(
    new T.CylinderGeometry(0.16, 0.126, 0.39, 14),
    dark,
    pose(up(plantAt, 0.195)),
  );
  for (let i = 0; i < 30; i++) {
    const t = i * 2.39996,
      h = 0.42 + (((i * 11) % 29) / 29) * 0.75;
    const leafBase = up(plantAt, h),
      reach = 0.13 + ((i * 7) % 17) / 50;
    const tip = up(leafBase, 0.08 + reach * 0.36).add(
      new T.Vector3(Math.cos(t) * reach, 0, Math.sin(t) * reach),
    );
    rod(up(plantAt, 0.32), leafBase, 0.012, plant);
    const mid = leafBase
      .clone()
      .lerp(tip, 0.52)
      .add(new T.Vector3(0, 0.07, 0));
    const width = new T.Vector3(-Math.sin(t) * 0.046, 0, Math.cos(t) * 0.046);
    quad(
      leafBase,
      mid.clone().add(width),
      tip,
      mid.clone().sub(width),
      i % 4 ? plant : youngLeaf,
    );
  }
  for (const [u, v, top, w] of [
    [449, 135, 97, 18],
    [670, 116, 85, 13],
  ]) {
    const b = floorPoint(u, v),
      h = ((v - top) * photo.eye) / (v - photo.cy);
    block(
      up(b, h / 2).add(new T.Vector3(0, 0, 0.04)),
      (w * photo.eye) / (v - photo.cy),
      h,
      0.12,
      door,
    );
  }
  for (const [u, v, at] of [
    [254, 123, 72],
    [393, 131, 81],
    [450, 134, 88],
    [531, 104, 61],
    [629, 110, 67],
    [449, 322, 269],
  ]) {
    const b = floorPoint(u, v),
      h = ((v - at) * photo.eye) / (v - photo.cy);
    block(up(b, h), 0.44, 0.082, 0.13, dark);
    block(up(b, h - 0.042), 0.34, 0.023, 0.12, light);
  }
  const root = new T.Group();
  for (const [material, geometries] of parts) {
    const merged = mergeGeometries(geometries);
    for (const g of geometries) g.dispose();
    if (merged) root.add(new T.Mesh(merged, material));
  }
  return { root, courtAreas, outline, textures: usedTextures };
}
