import * as T from "three";
import { kitColors } from "./league";

const tau = Math.PI * 2;
const ink = 0x272925;
function material(color: T.ColorRepresentation, roughness = 0.78) {
  return new T.MeshStandardMaterial({ color, roughness });
}
function mesh(
  group: T.Object3D,
  geo: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
function box(
  g: T.Object3D,
  w: number,
  h: number,
  d: number,
  m: T.Material,
  x: number,
  y: number,
  z: number,
) {
  return mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
}
function rod(
  g: T.Object3D,
  a: T.Vector3,
  b: T.Vector3,
  r: number,
  m: T.Material,
) {
  const v = b.clone().sub(a);
  const tube = mesh(g, new T.CylinderGeometry(r, r, v.length(), 8), m);
  tube.position.copy(a).add(b).multiplyScalar(0.5);
  tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return tube;
}
function canvasTexture(c: HTMLCanvasElement) {
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function courtTexture(half = false) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = half ? 600 : 1024;
  const p = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  let seed = 7;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  p.fillStyle = "#c89962";
  p.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 14) {
    for (let y = -Math.floor(rand() * 100); y < h; ) {
      const len = 64 + rand() * 130;
      const t = Math.round(rand() * 15);
      p.fillStyle = "rgb(" + [205 + t, 158 + t, 102 + t].join(",") + ")";
      p.fillRect(x, y, 13.7, len - 0.8);
      p.fillStyle = "rgba(88,56,30,.12)";
      p.fillRect(x + 3 + rand() * 5, y + 2, 0.8, len * 0.65);
      y += len;
    }
  }
  p.strokeStyle = half ? "#41413a" : "#fff5d9";
  p.lineWidth = 3.3;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    p.beginPath();
    p.moveTo(x1, y1);
    p.lineTo(x2, y2);
    p.stroke();
  };
  p.strokeRect(30, 28, w - 60, h - 56);
  const mid = w / 2;
  if (!half) {
    line(30, h / 2, w - 30, h / 2);
    p.beginPath();
    p.arc(mid, h / 2, 66, 0, tau);
    p.stroke();
  }
  const end = () => {
    p.strokeRect(mid - 79, 28, 158, 163);
    p.beginPath();
    p.arc(mid, 191, 63, 0, Math.PI);
    p.stroke();
    p.beginPath();
    p.setLineDash([10, 8]);
    p.arc(mid, 191, 63, Math.PI, tau);
    p.stroke();
    p.setLineDash([]);
    line(62, 28, 62, 80);
    line(w - 62, 28, w - 62, 80);
    p.beginPath();
    p.ellipse(mid, 80, mid - 62, 210, 0, 0, Math.PI);
    p.stroke();
    line(mid - 31, 55, mid + 31, 55);
  };
  end();
  if (!half) {
    p.save();
    p.translate(w, h);
    p.rotate(Math.PI);
    end();
    p.restore();
  }
  return canvasTexture(c);
}
function floor(g: T.Object3D, w: number, d: number, half = false) {
  const tex = courtTexture(half),
    m = new T.MeshStandardMaterial({ map: tex, roughness: 0.58 });
  const f = mesh(g, new T.PlaneGeometry(w, d), m, 0, 0.025, 0);
  f.rotation.x = -Math.PI / 2;
  return f;
}
function hoop(g: T.Object3D, x: number, z: number, dir: number, scale = 1) {
  const group = new T.Group();
  group.position.set(x, 0.04, z);
  group.scale.setScalar(scale);
  if (dir < 0) group.rotation.y = Math.PI;
  g.add(group);
  const black = material(ink),
    white = material(0xe9e5db),
    red = material(0xe56d2b),
    glass = new T.MeshStandardMaterial({
      color: 0xc9dedf,
      transparent: true,
      opacity: 0.4,
      roughness: 0.15,
    });
  box(group, 1.2, 0.36, 1.35, black, 0, 0.18, 0);
  rod(
    group,
    new T.Vector3(0, 0.3, 0),
    new T.Vector3(0, 3.05, 0.54),
    0.105,
    black,
  );
  box(group, 1.78, 0.98, 0.07, glass, 0, 3.32, 0.58);
  for (const x of [-0.89, 0.89])
    box(group, 0.048, 1, 0.07, white, x, 3.32, 0.58);
  for (const y of [2.83, 3.81])
    box(group, 1.81, 0.045, 0.07, white, 0, y, 0.58);
  for (const x of [-0.27, 0.27])
    box(group, 0.035, 0.35, 0.025, white, x, 3.16, 0.63);
  for (const y of [3, 3.33]) box(group, 0.56, 0.032, 0.025, white, 0, y, 0.63);
  const rim = mesh(
    group,
    new T.TorusGeometry(0.28, 0.034, 6, 24),
    red,
    0,
    2.93,
    0.92,
  );
  rim.rotation.x = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    rod(
      group,
      new T.Vector3(0.27 * Math.cos(a), 2.91, 0.92 + 0.27 * Math.sin(a)),
      new T.Vector3(
        0.15 * Math.cos(a + 0.35),
        2.55,
        0.92 + 0.15 * Math.sin(a + 0.35),
      ),
      0.014,
      white,
    );
  }
}
function jerseyPrint(kit: number, name: string, back: boolean) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 800;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = kitColors[kit];
  ctx.fillRect(0, 0, 640, 800);
  const r = 41;
  ctx.strokeStyle = "rgba(248,246,154,.54)";
  ctx.lineWidth = 2;
  for (let x = -1; x < 14; x++)
    for (let y = -1; y < 16; y++) {
      const cx = x * r * 1.5,
        cy = (y + (x % 2 ? 0.5 : 0)) * r * Math.sqrt(3);
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (k * tau) / 6;
        const px = cx + r * Math.cos(a),
          py = cy + r * Math.sin(a);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  ctx.fillStyle = "rgba(45,49,30,.12)";
  for (let x = 0; x < 640; x += 5)
    for (let y = 0; y < 800; y += 6) ctx.fillRect(x + (y % 2), y, 1, 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#171a17";
  ctx.font = back ? "38px Molot" : "bold 46px Arial";
  ctx.fillText(back ? name.toUpperCase() : "AR", 320, 244, 350);
  ctx.font = "211px Molot, Impact, sans-serif";
  ctx.strokeStyle = "#1b201b";
  ctx.lineWidth = 6;
  ctx.strokeText("10", 320, 416);
  ctx.fillStyle = [1, 3, 5].includes(kit) ? "#d7fa12" : "#f830af";
  ctx.fillText("10", 320, 416);
  if (!back) {
    ctx.font = "italic bold 45px Arial";
    ctx.lineWidth = 4;
    ctx.strokeText("supros", 320, 550);
    ctx.fillStyle = "#18b8d3";
    ctx.fillText("supros", 320, 550);
  }
  return canvasTexture(c);
}
export function jerseyModel(kit: number, name: string) {
  const root = new T.Group(),
    dark = material(0x171a17, 0.92);
  const hem = -1.9,
    shoulder = 1.91,
    seam = 0.45,
    neck = 0.61;
  function top(u: number, back = false) {
    const a = Math.abs(u),
      dip = Math.max(0, 1 - (a / neck) ** 2);
    return (
      shoulder -
      (back ? 0.22 : 0.68) * Math.sqrt(dip) -
      0.09 * Math.max(0, (a - neck) / (1 - neck))
    );
  }
  function vertex(u: number, y: number, back = false) {
    const a = Math.abs(u),
      t = (y - hem) / (shoulder - hem);
    const cut = Math.max(0, Math.min(1, (y - seam) / 1.08));
    const waist =
      1.36 - 0.1 * Math.sin(Math.PI * t) - 0.35 * Math.sin((cut * Math.PI) / 2);
    const folds =
      0.055 * Math.sin(13 * u + 1.5 * t) + 0.035 * Math.sin(18 * u - 3.6 * t);
    const x = u * waist + 0.03 * Math.sin(4 * t - 2 * u);
    const z =
      0.12 +
      0.44 * Math.sqrt(Math.max(0, 1 - 0.93 * u * u)) +
      folds * (1 - 0.22 * t) +
      0.06 * Math.sin(4 * t + u);
    const depth = back ? -z * 0.82 : z;
    return new T.Vector3(
      x,
      y + 0.045 * Math.sin(5 * u + 0.5) * (1 - t) ** 2,
      depth,
    );
  }
  function surface(
    cols: number,
    rows: number,
    point: (u: number, v: number) => T.Vector3,
    mat: T.Material,
    flip = false,
  ) {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows,
          p = point(u, v);
        pos.push(p.x, p.y, p.z);
        uv.push(flip ? 1 - u : u, (p.y - hem) / (shoulder - hem));
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * (cols + 1) + i;
        if (flip)
          idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
        else
          idx.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mesh(root, geo, mat);
  }
  for (const back of [false, true]) {
    const fabric = new T.MeshStandardMaterial({
      map: jerseyPrint(kit, name, back),
      side: T.DoubleSide,
      roughness: 0.88,
    });
    surface(
      56,
      48,
      (x, v) => {
        const u = x * 2 - 1;
        return vertex(u, hem + v * (top(u, back) - hem), back);
      },
      fabric,
      back,
    );
  }
  const sideMaterial = new T.MeshStandardMaterial({
    color: kitColors[kit],
    side: T.DoubleSide,
    roughness: 0.9,
  });
  const sample = (n: number, fn: (t: number) => T.Vector3) =>
    Array.from({ length: n }, (_, i) => fn(i / (n - 1)));
  function stitch(v: T.Vector3[], r: number) {
    const distinct = v.filter(
      (p, i) => i === 0 || p.distanceToSquared(v[i - 1]) > 0.00001,
    );
    mesh(
      root,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(distinct),
        distinct.length * 2,
        r,
        7,
        false,
      ),
      dark,
    );
  }
  const across = (u: number, t: number, y0: number, y1: number) =>
    vertex(u, y0).lerp(vertex(u, y1, true), t);
  for (const side of [-1, 1]) {
    surface(
      8,
      30,
      (u, v) => {
        const y = hem + v * (seam - hem);
        return across(side, u, y, y);
      },
      sideMaterial,
      side > 0,
    );
    surface(
      12,
      6,
      (x, v) => {
        const u = side * (neck + (1 - neck) * x);
        const p = across(u, v, top(u), top(u, true));
        p.y += 0.035 * Math.sin(v * Math.PI);
        return p;
      },
      sideMaterial,
      side > 0,
    );
    stitch(
      [
        ...sample(20, (t) => vertex(side, seam + t * (top(side) - seam))),
        ...sample(8, (t) => across(side, t, top(side), top(side, true))),
        ...sample(20, (t) =>
          vertex(side, top(side, true) - t * (top(side, true) - seam), true),
        ),
        ...sample(8, (t) => across(side, 1 - t, seam, seam)),
      ],
      0.052,
    );
  }
  stitch(
    [
      ...sample(36, (t) => {
        const u = (2 * t - 1) * neck;
        return vertex(u, top(u));
      }),
      ...sample(9, (t) => across(neck, t, top(neck), top(neck, true))),
      ...sample(36, (t) => {
        const u = (1 - 2 * t) * neck;
        return vertex(u, top(u, true), true);
      }),
      ...sample(9, (t) => across(-neck, 1 - t, top(-neck), top(-neck, true))),
    ],
    0.058,
  );
  for (const back of [false, true])
    stitch(
      sample(40, (t) => vertex(t * 2 - 1, hem + 0.045, back)),
      0.014,
    );
  return root;
}

export function academyModel() {
  const root = new T.Group(),
    base = material(0x414541);
  box(root, 10.6, 0.4, 8.3, base, 0, -0.22, 0);
  floor(root, 10.25, 8, true);
  hoop(root, 0, -3.55, 1, 0.65);
  function pawn(color: number) {
    const g = new T.Group();
    root.add(g);
    const m = material(color, 0.48);
    mesh(g, new T.CylinderGeometry(0.39, 0.44, 0.64, 36), m, 0, 0.34, 0);
    mesh(g, new T.CylinderGeometry(0.37, 0.39, 0.05, 36), m, 0, 0.68, 0);
    return g;
  }
  const lime = pawn(0xbefa06),
    black = pawn(0x343937);
  const ball = mesh(
    root,
    new T.SphereGeometry(0.235, 20, 15),
    material(0xdd752e),
    0,
    0.25,
    0,
  );
  for (let i = 0; i < 3; i++) {
    const seam = new T.Mesh(
      new T.TorusGeometry(0.235, 0.008, 5, 40),
      material(0x342b24),
    );
    seam.rotation.set(i === 0 ? Math.PI / 2 : 0, i === 1 ? Math.PI / 2 : 0, 0);
    ball.add(seam);
  }
  const from = new T.Vector3(-2.2, 0.36, 1.9),
    withBall = new T.Vector3(0.95, 0.36, 1.42),
    open = new T.Vector3(-0.65, 0.36, -1.35);
  const arrow = new T.ArrowHelper(
    new T.Vector3(1, 0, 0),
    from,
    2,
    0xfcf8e9,
    0.43,
    0.32,
  );
  root.add(arrow);
  const setStep = (s: number, immediate = false) => {
    const target = s === 0 ? from : open;
    const owner = s === 2 ? open : s === 0 ? from : withBall;
    const at = owner.clone().add(new T.Vector3(0.51, -0.1, 0.07));
    const dest = new T.Vector3(target.x, 0, target.z);
    black.position.set(withBall.x, 0, withBall.z);
    if (immediate) {
      lime.position.copy(dest);
      ball.position.copy(at);
    } else {
      lime.position.lerp(dest, 0.105);
      ball.position.lerp(at, 0.12);
    }
    const start = (s === 0 ? from : s === 1 ? from : withBall).clone(),
      end = (s === 0 ? withBall : open).clone();
    start.y = 0.11;
    end.y = 0.11;
    const v = end.sub(start);
    arrow.position.copy(start);
    arrow.setDirection(v.clone().normalize());
    arrow.setLength(v.length() - 0.5, 0.38, 0.26);
  };
  return { root, setStep };
}
