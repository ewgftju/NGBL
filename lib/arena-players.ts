import * as T from "three";
import { courts } from "./arena-geometry";
import {
  ballRadius,
  bodyLift,
  createCourtGame,
  rightHand,
  type PlayerPose,
} from "./arena-game";

const count = 20;
const kits = [
  { shirt: 0xc1ed18, shorts: 0x30472b, trim: 0x273425 },
  { shirt: 0x6538af, shorts: 0x472271, trim: 0xffedcb },
  { shirt: 0x008fba, shorts: 0x113f60, trim: 0xf4fffa },
  { shirt: 0xd33368, shorts: 0x6c203e, trim: 0xffedc9 },
];
const skin = [0xbd8058, 0xe7a97b, 0xb37856, 0xe8bc94, 0xce9068, 0x995f45];
const hair = [0x302422, 0x211b19, 0x543c30, 0x3d2b22];
const ivory = 0xf8f1dc;
const up = new T.Vector3(0, 1, 0);
const identity = new T.Quaternion();
const backwards = new T.Quaternion().setFromAxisAngle(up, Math.PI);
const flat = new T.Quaternion().setFromAxisAngle(
  new T.Vector3(1, 0, 0),
  -Math.PI / 2,
);

function paintedTexture(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function ballTexture() {
  return paintedTexture(256, 128, (ctx) => {
    ctx.fillStyle = "#fa761d";
    ctx.fillRect(0, 0, 256, 128);
    ctx.lineWidth = 3.7;
    ctx.strokeStyle = "#492b20";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 64) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
    }
    for (const side of [-1, 0, 1]) {
      for (let x = 0; x <= 256; x += 2) {
        const y = 64 + side * (29 + 13 * Math.cos((Math.PI * x) / 64));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  });
}

// Each batch draws the same piece on every figure in one call. Colours stay on
// the GPU while a player runs, turns or reaches for the ball.
function batch(
  root: T.Group,
  geo: T.BufferGeometry,
  mat: T.Material,
  capacity: number,
) {
  const mesh = new T.InstancedMesh(geo, mat, capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.receiveShadow = mat instanceof T.MeshStandardMaterial;
  root.add(mesh);
  return { mesh, used: 0 };
}
type Batch = ReturnType<typeof batch>;

export function createSchoolGames() {
  const root = new T.Group();
  const numbers = paintedTexture(320, 64, (ctx) => {
    ctx.fillStyle = "white";
    ctx.font = "bold 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 5; i++) ctx.fillText(String(i + 4), 32 + 64 * i, 35);
  });
  const softCircle = paintedTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
    g.addColorStop(0, "rgba(45,32,21,.77)");
    g.addColorStop(0.45, "rgba(55,38,26,.53)");
    g.addColorStop(1, "rgba(60,40,28,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  const leather = ballTexture();
  const uniform = new T.MeshStandardMaterial({ roughness: 0.81 });
  const numberInk = new T.MeshBasicMaterial({
    map: numbers,
    alphaTest: 0.38,
    toneMapped: false,
  });
  const shade = new T.MeshBasicMaterial({
    map: softCircle,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const rubber = new T.MeshStandardMaterial({ map: leather, roughness: 0.72 });
  const oval = batch(root, new T.SphereGeometry(1, 12, 9), uniform, count * 36);
  const cap = batch(
    root,
    new T.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, 1.66),
    uniform,
    count,
  );
  const profile = [
    [0.78, -0.5],
    [0.94, -0.46],
    [0.88, -0.16],
    [1, 0.26],
    [0.86, 0.41],
    [0.49, 0.5],
  ];
  const shirt = batch(
    root,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      14,
    ),
    uniform,
    count,
  );
  const hem = batch(
    root,
    new T.CylinderGeometry(1, 0.96, 1, 14),
    uniform,
    count * 2,
  );
  const shadows = batch(root, new T.PlaneGeometry(1, 1), shade, count + 2);
  const balls = batch(root, new T.SphereGeometry(1, 18, 14), rubber, 2);
  const bibs = Array.from({ length: 5 }, (_, i) => {
    const g = new T.PlaneGeometry(1, 1),
      uv = g.getAttribute("uv");
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 5);
    return batch(root, g, numberInk, 8);
  });
  const batches = [oval, cap, shirt, hem, shadows, balls, ...bibs];
  const player = new T.Matrix4(),
    local = new T.Matrix4(),
    world = new T.Matrix4();
  const pos = new T.Vector3(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion(),
    delta = new T.Vector3(),
    color = new T.Color();
  let painted = false;
  function part(
    b: Batch,
    tint: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    q = identity,
  ) {
    local.compose(pos.set(x, y, z), q, scale.set(w, h, d));
    b.mesh.setMatrixAt(b.used, world.multiplyMatrices(player, local));
    if (!painted) b.mesh.setColorAt(b.used, color.setHex(tint));
    b.used++;
  }
  function segment(
    tint: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
    depth = r,
  ) {
    delta.set(bx - ax, by - ay, bz - az);
    const length = delta.length();
    rotation.setFromUnitVectors(up, delta.multiplyScalar(1 / length));
    part(
      oval,
      tint,
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      r,
      length * 0.54,
      depth,
      rotation,
    );
  }
  function figure(p: PlayerPose, id: number) {
    const kit = kits[Math.floor(id / 5)],
      tone = skin[(id * 5 + Math.floor(id / 5)) % skin.length],
      dark = hair[id % hair.length];
    const bob = (bodyLift(p) - p.jump) / p.scale;
    player.compose(
      pos.set(p.x, p.floor + bodyLift(p), p.z),
      rotation.setFromAxisAngle(up, p.yaw),
      scale.setScalar(p.scale),
    );
    part(shirt, kit.shirt, 0, 0.948, 0.018, 0.239, 0.445, 0.15);
    part(hem, kit.shorts, 0, 0.704, 0, 0.19, 0.124, 0.14);
    part(hem, kit.trim, 0, 0.751, 0.011, 0.209, 0.031, 0.141);
    part(oval, tone, 0, 1.174, 0.016, 0.084, 0.113, 0.081);
    part(oval, tone, 0, 1.335, 0.025, 0.16, 0.183, 0.154);
    part(cap, dark, 0, 1.37, 0.008, 0.164, 0.168, 0.157);
    if (id % 4 === 1) part(oval, dark, 0, 1.408, -0.14, 0.091, 0.09, 0.092);
    if (id % 4 === 3)
      part(oval, dark, 0.082, 1.472, -0.086, 0.086, 0.087, 0.082);
    part(oval, tone, 0, 1.315, 0.166, 0.038, 0.042, 0.035);
    const bib = bibs[id % 5];
    part(bib, kit.trim, 0, 0.99, 0.169, 0.165, 0.167, 1);
    part(bib, kit.trim, 0, 1.0, -0.135, 0.165, 0.167, 1, backwards);
    for (const side of [-1, 1]) {
      const stride = Math.sin(p.stride) * side * p.speed;
      const ankleX = side * (0.117 + 0.071 * p.defense),
        ankleZ = 0.235 * stride - 0.023;
      const ankleY =
        0.103 + Math.max(0, -Math.cos(p.stride) * side) * p.speed * 0.126 - bob;
      const hipX = side * 0.102,
        kneeX = side * (0.126 + 0.043 * p.defense);
      const kneeZ = 0.039 + 0.132 * stride + 0.06 * p.defense,
        kneeY = 0.392 + 0.064 * p.speed * Math.max(0, stride);
      segment(
        kit.shorts,
        hipX,
        0.714,
        -0.006,
        kneeX,
        T.MathUtils.lerp(0.714, kneeY, 0.67),
        kneeZ * 0.66,
        0.108,
        0.124,
      );
      segment(
        tone,
        hipX + side * 0.009,
        0.514,
        kneeZ * 0.49,
        kneeX,
        kneeY,
        kneeZ,
        0.079,
      );
      segment(tone, kneeX, kneeY + 0.018, kneeZ, ankleX, ankleY, ankleZ, 0.065);
      segment(
        ivory,
        ankleX,
        ankleY + 0.115,
        ankleZ + 0.013,
        ankleX,
        ankleY,
        ankleZ,
        0.066,
      );
      part(
        oval,
        kit.trim,
        ankleX,
        ankleY - 0.035,
        ankleZ + 0.052,
        0.08,
        0.059,
        0.142,
      );
      part(
        oval,
        ivory,
        ankleX,
        ankleY - 0.068,
        ankleZ + 0.059,
        0.082,
        0.026,
        0.144,
      );
      const hand =
        side === 1
          ? rightHand(p)
          : {
              x: -0.265 - 0.23 * p.defense + 0.095 * p.shoot,
              y: 0.77 + 0.16 * p.defense + p.reach * 0.26 + p.shoot * 0.68,
              z: 0.12 - 0.14 * stride + 0.23 * p.reach + 0.2 * p.shoot,
            };
      const shoulder = side * 0.195,
        elbowX = hand.x * 0.54 + side * (0.14 - 0.05 * p.shoot);
      const elbowY = 0.905 + 0.11 * p.defense + 0.11 * p.reach + 0.35 * p.shoot;
      const elbowZ = 0.05 - 0.065 * stride + 0.13 * p.reach + 0.12 * p.shoot;
      part(oval, tone, shoulder, 1.083, 0.008, 0.074, 0.089, 0.079);
      segment(tone, shoulder, 1.082, 0.008, elbowX, elbowY, elbowZ, 0.066);
      segment(tone, elbowX, elbowY, elbowZ, hand.x, hand.y, hand.z, 0.052);
      part(oval, tone, hand.x, hand.y, hand.z, 0.061, 0.065, 0.066);
    }
    player.identity();
    const spread = p.scale + p.jump * 0.22;
    part(
      shadows,
      0xffffff,
      p.x + 0.13,
      p.floor + 0.012,
      p.z - 0.05,
      0.94 * spread,
      1.15 * spread,
      1,
      flat,
    );
  }
  const matches = [
    { court: courts.Низ, start: 0, sample: createCourtGame(courts.Низ, false) },
    {
      court: courts.Верх,
      start: 10,
      sample: createCourtGame(courts.Верх, true),
    },
  ];
  function update(seconds: number | null) {
    root.visible = seconds !== null;
    if (seconds === null) return;
    for (const b of batches) b.used = 0;
    for (const { court, start: offset, sample } of matches) {
      const game = sample(seconds);
      game.players.forEach((p, i) => figure(p, offset + i));
      const { x, y, z } = game.ball;
      player.identity();
      rotation.setFromAxisAngle(up, seconds * 5.2 + offset);
      part(
        balls,
        0xffffff,
        x,
        y,
        z,
        ballRadius,
        ballRadius,
        ballRadius,
        rotation,
      );
      const spread = 0.29 + Math.min(2.5, y - court.floor) * 0.13;
      part(
        shadows,
        0xffffff,
        x + 0.06,
        court.floor + 0.017,
        z - 0.015,
        spread,
        spread,
        1,
        flat,
      );
    }
    for (const b of batches) {
      b.mesh.count = b.used;
      b.mesh.instanceMatrix.needsUpdate = true;
      if (!painted && b.mesh.instanceColor)
        b.mesh.instanceColor.needsUpdate = true;
    }
    painted = true;
  }
  return {
    root,
    update,
    dispose() {
      for (const b of batches) {
        b.mesh.dispose();
        b.mesh.geometry.dispose();
      }
      for (const m of [uniform, numberInk, shade, rubber]) m.dispose();
      for (const t of [numbers, softCircle, leather]) t.dispose();
    },
  };
}
