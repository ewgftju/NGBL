import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  courtMap,
  playingArea,
  surfaceMap,
  type Court,
} from "./arena-materials";
import type { Hall } from "./league";

export const courts: Record<Hall, Court> = {
  Низ: { x: -6.87, z: 1.12, floor: 0.055, width: 14.68, length: 23.58 },
  Верх: { x: 7.07, z: -4.17, floor: 0.58, width: 11.78, length: 18.65 },
};
const up = new T.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type Material = T.MeshStandardMaterial;
type Corner = [number, number];

function metricUv(g: T.BufferGeometry, tile: number) {
  const p = g.getAttribute("position"),
    n = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i)),
      nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
    else if (nx > nz) uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile);
    else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
  }
}

export function makeArena(
  woodImage: HTMLImageElement,
  stoneImage: HTMLImageElement,
  ambient: HTMLImageElement,
  anisotropy: number,
) {
  const root = new T.Group();
  const parts = new Map<Material, T.BufferGeometry[]>();
  const wood = surfaceMap(woodImage, anisotropy),
    stone = surfaceMap(stoneImage, anisotropy);
  const textures: T.Texture[] = [wood, stone];
  const material = (
    color: T.ColorRepresentation,
    roughness = 0.78,
    metalness = 0,
    map: T.Texture | null = null,
  ) => new T.MeshStandardMaterial({ color, roughness, metalness, map });
  const concrete = material(0xb2afa9, 0.9, 0, stone),
    cap = material(0xaaa69d, 0.72);
  const foundation = material(0x84847e, 0.88, 0, stone),
    paving = material(0xb4b0a4, 0.84, 0, stone);
  for (const m of [concrete, foundation, paving]) {
    m.bumpMap = stone;
    m.bumpScale = 0.021;
  }
  const frame = material(0x393b38, 0.39, 0.57),
    aluminium = material(0x757873, 0.38, 0.65);
  const joint = material(0x534f46, 0.9),
    rubber = material(0x303536, 0.92);
  const benchWood = material(0xc5a275, 0.53, 0, wood),
    seat = material(0xacb346, 0.5);
  const darkSeat = material(0x6f7932, 0.63),
    door = material(0x726349, 0.72, 0.05);
  const white = material(0xf7f2e0, 0.58),
    orange = material(0xd96527, 0.39, 0.35);
  const glass = material(0xa7c4ba, 0.18, 0.2),
    board = material(0xdbe4df, 0.19, 0.06);
  for (const [m, opacity] of [
    [glass, 0.25],
    [board, 0.2],
  ] as const) {
    m.transparent = true;
    m.opacity = opacity;
    m.depthWrite = false;
    m.side = T.DoubleSide;
    m.forceSinglePass = true;
  }
  const light = material(0xffdb91, 0.33);
  light.emissive.setHex(0xffce7b);
  light.emissiveIntensity = 2.8;
  const leaf = material(0x627d38, 0.83),
    leafTip = material(0x8a9a46, 0.73);

  // Opaque components are closed solids. Meshes share draw calls by material,
  // without changing the position, scale or texture of any part during orbit.
  function add(
    g: T.BufferGeometry,
    m: Material,
    position: T.Vector3,
    yaw = 0,
    tile = 0,
    rotation?: T.Quaternion,
  ) {
    if (tile) metricUv(g, tile);
    if (rotation) g.applyQuaternion(rotation);
    else if (yaw) g.rotateY(yaw);
    g.translate(position.x, position.y, position.z);
    if (g.index) {
      const original = g;
      g = g.toNonIndexed();
      original.dispose();
    }
    if (!parts.has(m)) parts.set(m, []);
    parts.get(m)!.push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Material,
    yaw = 0,
    r = 0,
  ) {
    const g = r
      ? new RoundedBoxGeometry(
          w,
          h,
          d,
          1,
          Math.min(r, w * 0.24, h * 0.24, d * 0.24),
        )
      : new T.BoxGeometry(w, h, d);
    add(g, m, v(x, y, z), yaw, m.map ? (m.map === stone ? 3.05 : 2.15) : 0);
  }
  function beam(a: T.Vector3, b: T.Vector3, r: number, m: Material, sides = 8) {
    const delta = b.clone().sub(a);
    add(
      new T.CylinderGeometry(r, r, delta.length(), sides),
      m,
      a.clone().lerp(b, 0.5),
      0,
      0,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    );
  }
  function strut(
    a: T.Vector3,
    b: T.Vector3,
    w: number,
    d: number,
    m: Material,
  ) {
    const delta = b.clone().sub(a);
    add(
      new T.BoxGeometry(w, delta.length(), d),
      m,
      a.clone().lerp(b, 0.5),
      0,
      0,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    );
  }
  function slab(
    points: Corner[],
    bottom: number,
    top: number,
    m: Material,
    bevel = 0.035,
  ) {
    const shape = new T.Shape();
    points.forEach(([x, z], i) =>
      i ? shape.lineTo(x, -z) : shape.moveTo(x, -z),
    );
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, {
      depth: top - bottom - 2 * bevel,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
      steps: 1,
    });
    g.rotateX(-Math.PI / 2);
    add(g, m, v(0, bottom + bevel, 0), 0, 3.05);
  }
  const footprint: Corner[] = [
    [-14.58, 13.33],
    [-14.58, -10.94],
    [0.69, -10.94],
    [0.69, -13.84],
    [12.69, -13.84],
    [13.4, -13.13],
    [13.4, 10.6],
    [12.53, 12.2],
    [10.96, 13.33],
  ];
  slab(footprint, -0.74, 0.0, foundation, 0.055);
  slab(
    [
      [0.83, -13.64],
      [12.6, -13.64],
      [13.19, -13.04],
      [13.19, 5.42],
      [0.83, 5.42],
    ],
    0.0,
    0.543,
    concrete,
  );
  // The parquet has one uninterrupted surface on each plinth.
  const boardEdge = material(0xa28158, 0.76);
  for (const [hall, court] of Object.entries(courts)) {
    const thickness = hall === "Низ" ? 0.06 : 0.055;
    const edges = new T.BoxGeometry(court.width, thickness, court.length);
    const index = edges.getIndex()!;
    edges.setIndex(
      edges.groups
        .filter((group) => group.materialIndex !== 2)
        .flatMap((group) =>
          Array.from({ length: group.count }, (_, i) =>
            index.getX(group.start + i),
          ),
        ),
    );
    add(edges, boardEdge, v(court.x, court.floor - thickness / 2, court.z));
    const map = courtMap(court, woodImage, ambient, anisotropy);
    textures.push(map);
    const parquet = material(0xfae6c9, 0.46, 0.025, map);
    parquet.userData.hall = hall;
    const g = new T.PlaneGeometry(court.width, court.length).rotateX(
      -Math.PI / 2,
    );
    add(g, parquet, v(court.x, court.floor, court.z));
  }

  // A local horizontal coordinate follows the wall, and depth is measured
  // towards the interior. Open window bays stay open from both sides.
  function run(a: Corner, b: Corner) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx),
      tx = dx / length,
      tz = dz / length;
    const at = (u: number, h: number, inset = 0) =>
      v(a[0] + tx * u - tz * inset, h, a[1] + tz * u + tx * inset);
    function brick(
      u: number,
      y: number,
      inset: number,
      w: number,
      h: number,
      d: number,
      m: Material,
      r = 0,
    ) {
      const p = at(u, y, inset);
      box(p.x, p.y, p.z, w, h, d, m, yaw, r);
    }
    return { length, yaw, at, brick };
  }
  function wall(
    a: Corner,
    b: Corner,
    base: number,
    top: number,
    bays: number,
    windows: boolean,
  ) {
    const { length: L, brick, at, yaw } = run(a, b),
      thick = 0.39,
      bay = L / bays,
      height = top - base;
    if (windows) {
      const sill = 0.75,
        head = 0.37,
        gap = height - sill - head;
      brick(L / 2, base + sill / 2, 0, L, sill, thick, concrete);
      brick(L / 2, top - head / 2, 0, L, head, thick, concrete);
      brick(L / 2, base + sill + 0.025, 0, L, 0.065, thick + 0.13, cap);
      for (let i = 0; i <= bays; i++)
        brick(i * bay, base + sill + gap / 2, 0, 0.29, gap, thick, concrete);
      for (let i = 0; i < bays; i++) {
        const mid = (i + 0.5) * bay,
          w = bay - 0.29,
          y = base + sill + gap / 2;
        // One transparent pane per opening; metal perimeter and transoms have depth.
        const g = new T.PlaneGeometry(w - 0.08, gap - 0.07);
        add(g, glass, at(mid, y, 0), yaw);
        for (const s of [-1, 1])
          brick(mid + s * (w / 2 - 0.035), y, 0, 0.075, gap, 0.14, frame);
        for (const s of [-1, 1])
          brick(mid, y + s * (gap / 2 - 0.034), 0, w, 0.07, 0.14, frame);
        brick(mid, y, 0, 0.062, gap, 0.11, frame);
        brick(mid, base + sill + gap * 0.66, 0, w, 0.068, 0.125, frame);
      }
    } else {
      for (let i = 0; i < bays; i++) {
        brick(
          (i + 0.5) * bay,
          base + height / 2,
          0,
          bay - 0.025,
          height,
          thick,
          concrete,
          0.014,
        );
      }
      brick(L / 2, base + 0.2, 0.215, L, 0.35, 0.07, joint);
      brick(L / 2, base + 0.405, 0.213, L, 0.055, 0.08, cap);
    }
    brick(L / 2, top + 0.038, 0, L + 0.19, 0.095, thick + 0.11, cap, 0.021);
  }
  wall([-14.36, 13.05], [-14.36, -10.72], 0.015, 4.12, 6, true);
  wall([-14.36, -10.72], [0.86, -10.72], 0.015, 4.12, 6, false);
  wall([0.86, -10.72], [0.86, -13.61], 0.54, 4.54, 1, false);
  wall([0.86, -13.61], [12.63, -13.61], 0.54, 4.54, 5, false);
  wall([12.63, -13.61], [13.17, -13.07], 0.54, 4.54, 1, false);
  wall([13.17, -13.07], [13.17, 5.18], 0.54, 4.54, 5, true);

  function rail(
    a: Corner,
    b: Corner,
    bottom: number,
    top: number,
    spacing = 1.75,
  ) {
    const { at, length: L } = run(a, b),
      count = Math.ceil(L / spacing);
    for (let i = 0; i <= count; i++) {
      const u = (L * i) / count,
        p = at(u, bottom + 0.03);
      box(p.x, p.y, p.z, 0.105, 0.06, 0.105, frame);
      beam(at(u, bottom + 0.04), at(u, top), 0.029, frame);
    }
    beam(at(0, top), at(L, top), 0.043, frame);
    beam(
      at(0, bottom + (top - bottom) * 0.54),
      at(L, bottom + (top - bottom) * 0.54),
      0.025,
      aluminium,
    );
  }
  // Fixed architectural cutaways keep both courts visible past the division wall.
  box(0.78, 0.59, -2.58, 0.44, 1.18, 16.09, concrete);
  box(0.78, 1.22, -2.58, 0.53, 0.1, 16.14, cap);
  rail([0.78, -10.52], [0.78, 5.36], 1.26, 1.71);
  box(0.78, 1.22, 9.1, 0.44, 2.44, 7.05, concrete);
  box(0.78, 2.48, 9.1, 0.54, 0.1, 7.15, cap);
  rail([-14.34, 13.05], [-11.75, 13.05], 0.02, 0.84);
  rail([-2.6, 13.05], [-0.5, 13.05], 0.02, 0.84);

  function entrance() {
    const front = run([4.56, 12.47], [11.01, 12.47]);
    box(7.76, 0.07, 10.04, 7.28, 0.14, 5.0, paving);
    function glazing(a: Corner, b: Corner, n: number) {
      const { length: L, at, yaw, brick } = run(a, b),
        h = 2.43;
      for (let i = 0; i < n; i++) {
        const bay = L / n,
          u = bay * (i + 0.5),
          g = new T.PlaneGeometry(bay - 0.065, h - 0.1);
        add(g, glass, at(u, 0.14 + h / 2), yaw);
      }
      for (let i = 0; i <= n; i++)
        brick((i * L) / n, 0.14 + h / 2, 0, 0.072, h, 0.12, frame);
      for (const y of [0.18, 1.99, 2.54])
        brick(L / 2, y, 0, L, 0.083, 0.12, frame);
    }
    glazing([4.56, 12.47], [11.01, 12.47], 6);
    glazing([11.01, 12.47], [12.44, 11.45], 2);
    glazing([12.44, 11.45], [12.44, 7.42], 3);
    for (const s of [1.97, 2.31]) {
      const p = front.at(s, 1.11, 0.105);
      beam(p, p.clone().add(v(0, 0.49, 0)), 0.026, aluminium);
    }
    for (const x of [4.3, 11.2]) {
      box(x, 1.4, 11.77, 0.18, 2.57, 0.22, frame);
    }
    for (let i = 0; i < 15; i++) {
      box(4.4 + i * 0.46, 2.55, 12.42, 0.27, 0.058, 0.94, benchWood);
    }
    for (const x of [4.34, 11.18])
      box(x, 1.46, 12.54, 0.31, 2.8, 0.39, concrete);
    slab(
      [
        [4.04, 13.0],
        [11.28, 13.0],
        [12.71, 11.91],
        [12.71, 10.61],
        [10.93, 11.89],
        [4.04, 11.89],
      ],
      2.57,
      3.14,
      concrete,
    );
    front.brick(3.21, 2.515, 0, 6.7, 0.1, 0.26, frame);
    front.brick(3.25, 2.64, 0.6, 6.75, 0.056, 0.055, aluminium);
    // The lobby and the upper court meet at a permanent landing and three risers.
    const stairX = 2.96;
    for (let i = 0; i < 3; i++) {
      const h = (3 - i) * 0.18;
      box(stairX, h / 2, 5.55 + i * 0.31, 2.34, h, 0.31, paving);
    }
    rail([1.74, 5.46], [1.74, 6.24], 0.19, 1.04);
    box(8.74, 1.32, 7.47, 5.87, 2.45, 0.24, concrete);
    box(8.76, 0.16, 7.64, 5.89, 0.15, 0.13, joint);
    box(6.63, 1.15, 7.63, 1.1, 2.0, 0.13, door);
    for (const x of [6.11, 7.15]) box(x, 1.17, 7.71, 0.055, 2.1, 0.08, frame);
    box(6.63, 2.19, 7.71, 1.1, 0.07, 0.08, frame);
    box(6.65, 1.65, 7.707, 0.74, 0.61, 0.029, glass);
    box(10.43, 2.14, 7.615, 1.08, 0.24, 0.08, frame);
    for (let n = 0; n < 6; n++)
      box(10.0 + n * 0.17, 2.14, 7.668, 0.088, 0.17, 0.035, aluminium);
    box(12.33, 0.63, 9.63, 0.53, 1.09, 3.4, concrete);
    // Main entrance steps reach the ground under the continuous plinth.
    const top = 13.36,
      width = 2.56;
    for (let i = 0; i < 5; i++) {
      const h = (5 - i) * 0.146,
        z = top + 0.15 + i * 0.3;
      box(1.78, -0.74 + h / 2, z, width, h, 0.306, foundation);
      box(1.78, -0.74 + h - 0.017, z + 0.012, width + 0.036, 0.038, 0.31, cap);
    }
    for (const x of [0.47, 3.09]) {
      beam(v(x, -0.01, top), v(x, 0.77, top), 0.041, frame);
      beam(v(x, -0.6, top + 1.32), v(x, 0.15, top + 1.32), 0.04, frame);
      beam(v(x, 0.77, top), v(x, 0.15, top + 1.32), 0.047, aluminium);
    }
  }
  entrance();

  function basket(c: Court, sign: number) {
    const { end, rimInset } = playingArea(c);
    const rimZ = c.length / 2 - end - rimInset;
    const at = (x: number, y: number, z: number) =>
      v(c.x + x, c.floor + y, c.z + sign * (rimZ + z));
    const rimHeight = c.width < 13 ? 2.56 : 3.05;
    const rr = 0.249,
      boardZ = 0.35,
      boardW = c.width < 13 ? 1.52 : 1.78,
      boardH = boardW * 0.59;
    const boardBase = rimHeight - 0.17,
      baseZ = end + rimInset - 0.57;
    const cube = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      m: Material,
      r = 0,
    ) => {
      const p = at(x, y, z);
      box(p.x, p.y, p.z, w, h, d, m, 0, r);
    };
    cube(0, 0.2, baseZ, 0.98, 0.37, 0.88, rubber, 0.052);
    for (const x of [-0.33, 0.33]) {
      cube(x, 0.12, baseZ - 0.43, 0.12, 0.16, 0.14, frame, 0.024);
      strut(
        at(x, 0.35, baseZ + 0.13),
        at(x * 0.56, rimHeight * 0.71, baseZ - 0.15),
        0.13,
        0.16,
        frame,
      );
      strut(
        at(x, 0.33, baseZ - 0.3),
        at(x * 0.56, rimHeight * 0.71, baseZ - 0.15),
        0.092,
        0.105,
        aluminium,
      );
      strut(
        at(x * 0.56, rimHeight * 0.71, baseZ - 0.15),
        at(x * 0.72, rimHeight + 0.17, boardZ + 0.11),
        0.1,
        0.12,
        frame,
      );
      beam(
        at(x * 0.56, rimHeight * 0.71, baseZ - 0.15),
        at(x * 1.4, boardBase + boardH * 0.8, boardZ + 0.08),
        0.038,
        aluminium,
      );
    }
    cube(0, rimHeight + 0.15, boardZ + 0.1, boardW * 0.64, 0.1, 0.11, frame);
    const boardMid = boardBase + boardH / 2;
    add(new T.PlaneGeometry(boardW, boardH), board, at(0, boardMid, boardZ));
    for (const x of [-1, 1]) {
      cube(
        (x * boardW) / 2,
        boardMid,
        boardZ,
        0.045,
        boardH + 0.045,
        0.057,
        aluminium,
      );
      cube(
        x * 0.265,
        rimHeight + 0.16,
        boardZ - 0.021,
        0.032,
        0.36,
        0.02,
        white,
      );
    }
    for (const y of [boardBase, boardBase + boardH])
      cube(
        0,
        y,
        boardZ,
        boardW,
        0.049,
        0.062,
        y === boardBase ? rubber : aluminium,
      );
    for (const y of [rimHeight - 0.013, rimHeight + 0.335])
      cube(0, y, boardZ - 0.023, 0.55, 0.033, 0.026, white);
    cube(0, rimHeight - 0.014, boardZ - 0.077, 0.12, 0.08, 0.18, orange);
    const torus = new T.TorusGeometry(rr, 0.024, 7, 32).rotateX(Math.PI / 2);
    add(torus, orange, at(0, rimHeight, 0));
    const net = (a: number, r: number, y: number) =>
      at(Math.cos(a) * r, y, Math.sin(a) * r);
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6;
      for (const twist of [-1, 1]) {
        const mid = net(t + twist * 0.24, rr * 0.86, rimHeight - 0.17);
        beam(net(t, rr, rimHeight - 0.014), mid, 0.009, white, 4);
        beam(
          mid,
          net(t + twist * 0.52, rr * 0.58, rimHeight - 0.39),
          0.009,
          white,
          4,
        );
      }
    }
  }
  for (const c of Object.values(courts)) {
    basket(c, -1);
    basket(c, 1);
  }

  function bench(
    x: number,
    height: number,
    z: number,
    length: number,
    face: number,
    padded: boolean,
  ) {
    const local = (
      across: number,
      y: number,
      along: number,
      w: number,
      h: number,
      l: number,
      m: Material,
      r = 0,
    ) => {
      const xx = x + Math.cos(face) * across + Math.sin(face) * along;
      const zz = z - Math.sin(face) * across + Math.cos(face) * along;
      box(xx, height + y, zz, w, h, l, m, face, r);
    };
    for (const dz of [-length * 0.35, length * 0.35]) {
      local(0, 0.2, dz, 0.4, 0.4, 0.07, frame);
      local(-0.18, 0.55, dz, 0.052, 0.68, 0.055, frame);
    }
    for (const dx of [-0.17, 0, 0.17])
      local(dx, 0.44, 0, 0.145, 0.074, length, benchWood, 0.015);
    for (const y of [0.65, 0.81])
      local(-0.225, y, 0, 0.062, 0.125, length, benchWood, 0.015);
    if (padded) {
      for (const dz of [-0.48, 0, 0.48]) {
        local(-0.01, 0.51, dz, 0.385, 0.09, 0.42, seat, 0.042);
        local(-0.169, 0.66, dz, 0.083, 0.33, 0.42, seat, 0.04);
        local(-0.22, 0.65, dz, 0.037, 0.25, 0.35, darkSeat);
      }
    }
  }
  for (let i = 0; i < 5; i++)
    bench(-13.85, 0.055, -8.34 + i * 4.24, 2.78, 0, i % 2 === 0);
  for (let i = 0; i < 4; i++)
    bench(12.62, 0.58, -11.34 + i * 4.15, 2.38, Math.PI, i % 2 === 1);
  for (let i = 0; i < 3; i++)
    bench(-0.01, 0.07, -7.1 + i * 5.4, 2.5, Math.PI, i === 1);
  bench(10.06, 0.14, 9.45, 1.83, Math.PI / 2, false);

  function wallDoor(x: number, z: number, base: number) {
    box(x, base + 1.04, z, 1.0, 2.08, 0.12, door);
    for (const s of [-1, 1])
      box(x + s * 0.53, base + 1.05, z + 0.025, 0.07, 2.14, 0.17, frame);
    box(x, base + 2.11, z + 0.025, 1.12, 0.07, 0.17, frame);
    box(x + 0.32, base + 1.01, z + 0.1, 0.14, 0.034, 0.06, aluminium);
  }
  wallDoor(-0.08, -10.43, 0.055);
  wallDoor(11.73, -13.32, 0.58);
  function rearDetails(a: Corner, b: Corner, base: number) {
    const { length: L, brick } = run(a, b);
    brick(L / 2, base + 0.36, -0.206, L - 0.05, 0.08, 0.043, joint);
    brick(L / 2, base + 0.52, -0.205, L - 0.05, 0.055, 0.042, cap);
    const endHeight = base + 0.01 + (base > 0.2 ? 3.99 : 4.06);
    brick(L / 2, endHeight - 0.18, -0.213, L - 0.13, 0.052, 0.043, joint);
    for (const t of [0.13, 0.72]) {
      brick(L * t, base + 2.41, -0.222, 0.82, 0.39, 0.074, frame);
      for (let i = 0; i < 5; i++)
        brick(
          L * t,
          base + 2.26 + i * 0.072,
          -0.274,
          0.7,
          0.019,
          0.037,
          aluminium,
        );
    }
    const t = L * 0.39;
    brick(t, base + 1.05, -0.235, 0.99, 2.09, 0.095, door);
    for (const s of [-1, 1])
      brick(t + s * 0.53, base + 1.06, -0.268, 0.064, 2.14, 0.13, frame);
    brick(t, base + 2.11, -0.268, 1.12, 0.063, 0.13, frame);
    brick(t + 0.28, base + 0.94, -0.32, 0.23, 0.035, 0.06, aluminium);
  }
  rearDetails([-14.36, -10.72], [0.86, -10.72], 0.02);
  rearDetails([0.86, -13.61], [12.63, -13.61], 0.54);

  function wallLamp(x: number, y: number, z: number) {
    box(x, y, z, 0.7, 0.13, 0.24, frame, 0, 0.025);
    box(x, y - 0.069, z + 0.025, 0.54, 0.025, 0.17, light);
    const spot = new T.SpotLight(0xffc67b, 48, 5.7, 1.03, 0.9, 2);
    spot.position.set(x, y - 0.09, z + 0.14);
    spot.target.position.set(x, y - 1.55, z - 0.07);
    root.add(spot, spot.target);
  }
  wallLamp(-11.45, 3.28, -10.4);
  wallLamp(-3.07, 3.28, -10.4);
  wallLamp(3.56, 3.75, -13.29);
  wallLamp(10.15, 3.75, -13.29);
  wallLamp(9.56, 2.19, 7.69);

  function planter(x: number, y: number, z: number) {
    add(
      new T.CylinderGeometry(0.236, 0.18, 0.43, 18),
      rubber,
      v(x, y + 0.22, z),
    );
    for (let i = 0; i < 20; i++) {
      const a = i * 2.39996,
        h = 0.67 + (((i * 7) % 19) / 19) * 0.63,
        reach = 0.19 + (i % 4) * 0.063;
      const start = v(x, y + 0.43, z),
        stem = v(
          x + 0.035 * Math.cos(a),
          y + h - 0.18,
          z + 0.035 * Math.sin(a),
        );
      const end = v(
        x + reach * Math.cos(a),
        y + h + 0.12,
        z + reach * Math.sin(a),
      );
      beam(start, stem, 0.01, leaf, 4);
      const mid = stem
          .clone()
          .lerp(end, 0.52)
          .add(v(0, 0.13, 0)),
        side = v(-Math.sin(a) * 0.064, 0, Math.cos(a) * 0.064);
      for (const sign of [-1, 1]) {
        const edge = mid
          .clone()
          .addScaledVector(side, sign)
          .add(v(0, -0.037, 0));
        const g = new T.BufferGeometry().setFromPoints([
          stem,
          mid,
          edge,
          mid,
          end,
          edge,
        ]);
        g.setAttribute(
          "uv",
          new T.Float32BufferAttribute(new Array(12).fill(0), 2),
        );
        g.computeVertexNormals();
        const m = i % 3 ? leaf : leafTip;
        m.side = T.DoubleSide;
        add(g, m, v(0, 0, 0));
      }
    }
  }
  planter(9.78, 0.14, 11.46);

  for (const [m, geometries] of parts) {
    const mesh = new T.Mesh(mergeGeometries(geometries), m);
    if (m.userData.hall) mesh.userData.hall = m.userData.hall;
    mesh.castShadow = !m.transparent && m !== light;
    mesh.receiveShadow = !m.transparent && m !== light;
    root.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  return { root, textures };
}
