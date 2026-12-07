import * as T from "three";
import { jointNames, type Joint } from "./arena-game";

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = v(0, 1, 0),
  white = 0xffffff;
const skinTones = [0xbd805b, 0xe2a984, 0xa86d4c, 0xe8bb97, 0xc58e69, 0x946143];
const hairTones = [0x2d211d, 0x201b19, 0x4b3429, 0x362720];
const kits = [
  { jersey: "#b8ef32", shorts: 0x34472d, ink: "#243522", trim: 0xa5d53d },
  { jersey: "#7950bc", shorts: 0x462f74, ink: "#fff2c9", trim: 0xb79bd9 },
  { jersey: "#0298b3", shorts: 0x144762, ink: "#fffbde", trim: 0x66ced8 },
  { jersey: "#cf4068", shorts: 0x6f2743, ink: "#fff0d1", trim: 0xf6a5a6 },
];

const rest: Record<Joint, T.Vector3> = {
  leftHip: v(0.105, 0.77, 0),
  rightHip: v(-0.105, 0.77, 0),
  leftKnee: v(0.114, 0.415, 0.024),
  rightKnee: v(-0.114, 0.415, 0.024),
  leftAnkle: v(0.114, 0.065, -0.022),
  rightAnkle: v(-0.114, 0.065, -0.022),
  leftToe: v(0.122, 0.032, 0.138),
  rightToe: v(-0.122, 0.032, 0.138),
  leftShoulder: v(0.171, 1.185, 0),
  rightShoulder: v(-0.171, 1.185, 0),
  leftElbow: v(0.229, 0.943, 0.05),
  rightElbow: v(-0.229, 0.943, 0.05),
  leftWrist: v(0.222, 0.763, 0.161),
  rightWrist: v(-0.222, 0.763, 0.161),
  leftPalm: v(0.22, 0.716, 0.218),
  rightPalm: v(-0.22, 0.716, 0.218),
  head: v(0, 1.38, 0.009),
  nose: v(0, 1.389, 0.105),
};
const boneNames = [
  "pelvis",
  "chest",
  "skull",
  "leftHip",
  "leftKnee",
  "leftAnkle",
  "leftShoulder",
  "leftElbow",
  "leftWrist",
  "rightHip",
  "rightKnee",
  "rightAnkle",
  "rightShoulder",
  "rightElbow",
  "rightWrist",
] as const;
type BoneName = (typeof boneNames)[number];
const boneIndex = Object.fromEntries(
  boneNames.map((name, i) => [name, i]),
) as Record<BoneName, number>;
const pelvisRest = v(0, 0.77, 0),
  chestRest = v(0, 1.185, 0);
const origin = (name: BoneName) =>
  name === "pelvis"
    ? pelvisRest
    : name === "chest"
      ? chestRest
      : name === "skull"
        ? rest.head
        : rest[name];
type Ring = [T.Vector3, number, number, BoneName, BoneName?, number?];
type Section = [number, number, number, number?, number?];

// All body surfaces are bound to the same skeleton. The rings on both sides of
// a joint share bone weights so knees, shoulders and elbows bend continuously.
function athleteGeometry(id: number) {
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    joints: number[] = [],
    weights: number[] = [],
    index: number[] = [];
  const tone = skinTones[(id * 5 + Math.floor(id / 5)) % skinTones.length],
    hair = hairTones[id % 4],
    kit = kits[Math.floor(id / 5)];
  const color = new T.Color();
  function tube(rings: Ring[], tint: number, segments = 14, jersey = false) {
    const first = xyz.length / 3;
    color.setHex(tint);
    for (let i = 0; i < rings.length; i++) {
      const [center, rx, rz, one, two, weight = 0] = rings[i];
      for (let j = 0; j <= segments; j++) {
        const u = j / segments,
          theta = (u - 0.25) * Math.PI * 2;
        xyz.push(
          center.x + rx * Math.sin(theta),
          center.y,
          center.z + rz * Math.cos(theta),
        );
        rgb.push(color.r, color.g, color.b);
        joints.push(boneIndex[one], boneIndex[two ?? one], 0, 0);
        weights.push(1 - weight, weight, 0, 0);
        if (jersey) uv.push(u, 0.11 + (0.86 * (center.y - 0.775)) / 0.44);
        else uv.push(0.5, 0.025);
        if (i > 0 && j > 0) {
          const d = first + i * (segments + 1) + j,
            a = d - segments - 2;
          index.push(a, a + 1, d, a, d, d - 1);
        }
      }
    }
  }
  function contour(
    x: number,
    z: number,
    sections: Section[],
    bone: BoneName,
    tint: number,
    n = 14,
  ) {
    tube(
      sections.map(([y, rx, rz, dx = 0, dz = 0]) => [
        v(x + dx, y, z + dz),
        rx,
        rz,
        bone,
      ]),
      tint,
      n,
    );
  }
  function oval(
    c: T.Vector3,
    rx: number,
    ry: number,
    rz: number,
    bone: BoneName,
    tint: number,
    n = 12,
  ) {
    const rings: Ring[] = [];
    for (let k = 0; k <= 7; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / 7,
        r = Math.max(0.014, Math.cos(a));
      rings.push([v(c.x, c.y + Math.sin(a) * ry, c.z), rx * r, rz * r, bone]);
    }
    tube(rings, tint, n);
  }
  tube(
    [
      [v(0, 0.768, -0.005), 0.142, 0.103, "pelvis"],
      [v(0, 0.791, -0.007), 0.148, 0.11, "pelvis", "chest", 0.05],
      [v(0, 0.862, -0.008), 0.137, 0.096, "pelvis", "chest", 0.26],
      [v(0, 0.985, 0), 0.149, 0.1, "pelvis", "chest", 0.64],
      [v(0, 1.096, 0.007), 0.167, 0.111, "chest"],
      [v(0, 1.157, 0.003), 0.174, 0.102, "chest"],
      [v(0, 1.192, -0.003), 0.134, 0.082, "chest"],
      [v(0, 1.211, -0.003), 0.081, 0.067, "chest"],
    ],
    white,
    28,
    true,
  );
  contour(
    0,
    -0.002,
    [
      [1.164, 0.063, 0.056],
      [1.24, 0.057, 0.052],
      [1.299, 0.066, 0.058],
    ],
    "chest",
    tone,
  );
  contour(
    0,
    -0.004,
    [
      [0.671, 0.151, 0.106],
      [0.703, 0.156, 0.114],
      [0.785, 0.143, 0.102],
      [0.801, 0.139, 0.101],
    ],
    "pelvis",
    kit.shorts,
    20,
  );
  contour(
    0,
    -0.004,
    [
      [0.775, 0.145, 0.104],
      [0.79, 0.144, 0.104],
    ],
    "pelvis",
    kit.trim,
    20,
  );
  for (const side of ["left", "right"] as const) {
    const s = side === "left" ? 1 : -1;
    const hip = `${side}Hip` as const,
      knee = `${side}Knee` as const,
      ankle = `${side}Ankle` as const;
    const sh = `${side}Shoulder` as const,
      el = `${side}Elbow` as const,
      wr = `${side}Wrist` as const;
    tube(
      [
        [v(s * 0.114, 0.08, -0.019), 0.04, 0.045, knee, ankle, 0.75],
        [v(s * 0.114, 0.165, -0.016), 0.043, 0.05, knee],
        [v(s * 0.116, 0.276, -0.015), 0.057, 0.066, knee],
        [v(s * 0.115, 0.347, 0.011), 0.052, 0.057, knee],
        [v(s * 0.114, 0.414, 0.024), 0.057, 0.062, hip, knee, 0.5],
        [v(s * 0.113, 0.482, 0.021), 0.066, 0.071, hip],
        [v(s * 0.11, 0.606, 0.013), 0.081, 0.087, hip],
        [v(s * 0.103, 0.732, -0.001), 0.082, 0.093, hip, "pelvis", 0.24],
      ],
      tone,
    );
    tube(
      [
        [v(s * 0.11, 0.521, 0.017), 0.086, 0.093, hip],
        [v(s * 0.111, 0.554, 0.015), 0.088, 0.095, hip],
        [v(s * 0.106, 0.626, 0.003), 0.091, 0.105, hip, "pelvis", 0.13],
        [v(s * 0.089, 0.706, -0.003), 0.094, 0.111, hip, "pelvis", 0.52],
        [v(s * 0.069, 0.765, -0.006), 0.079, 0.102, "pelvis", hip, 0.08],
      ],
      kit.shorts,
      16,
    );
    contour(
      s * 0.11,
      0.017,
      [
        [0.522, 0.087, 0.094],
        [0.535, 0.088, 0.095],
      ],
      hip,
      kit.trim,
    );
    tube(
      [
        [v(s * 0.114, 0.078, -0.021), 0.045, 0.048, ankle, knee, 0.4],
        [v(s * 0.114, 0.122, -0.021), 0.046, 0.05, knee],
        [v(s * 0.115, 0.183, -0.016), 0.048, 0.055, knee],
        [v(s * 0.115, 0.197, -0.016), 0.048, 0.055, knee],
      ],
      0xf2efdf,
    );
    contour(
      s * 0.115,
      -0.016,
      [
        [0.173, 0.049, 0.056],
        [0.182, 0.049, 0.056],
      ],
      knee,
      kit.trim,
    );
    // A separate toe box, heel collar and outsole retain their shape at foot strike.
    contour(
      s * 0.114,
      0,
      [
        [0.012, 0.055, 0.11, 0, 0.045],
        [0.023, 0.06, 0.117, 0, 0.047],
        [0.033, 0.061, 0.118, 0, 0.046],
        [0.037, 0.06, 0.114, 0, 0.044],
      ],
      ankle,
      0xece9dc,
      18,
    );
    contour(
      s * 0.114,
      0,
      [
        [0.032, 0.06, 0.116, 0, 0.045],
        [0.053, 0.059, 0.113, 0, 0.044],
        [0.068, 0.055, 0.095, 0, 0.034],
        [0.091, 0.05, 0.063, 0, 0.002],
        [0.107, 0.044, 0.049, 0, -0.015],
      ],
      ankle,
      kit.shorts,
      18,
    );
    contour(
      s * 0.114,
      0.013,
      [
        [0.061, 0.052, 0.08, 0, 0.023],
        [0.072, 0.049, 0.07, 0, 0.02],
      ],
      ankle,
      kit.trim,
      16,
    );
    tube(
      [
        [v(s * 0.219, 0.694, 0.225), 0.03, 0.025, wr],
        [v(s * 0.221, 0.717, 0.215), 0.042, 0.03, wr],
        [v(s * 0.222, 0.748, 0.182), 0.038, 0.028, wr],
        [v(s * 0.222, 0.764, 0.162), 0.034, 0.032, el, wr, 0.5],
        [v(s * 0.226, 0.834, 0.124), 0.043, 0.041, el],
        [v(s * 0.228, 0.9, 0.075), 0.049, 0.047, el],
        [v(s * 0.229, 0.943, 0.05), 0.05, 0.051, sh, el, 0.5],
        [v(s * 0.22, 1.021, 0.026), 0.056, 0.055, sh],
        [v(s * 0.196, 1.111, 0.008), 0.062, 0.061, sh],
        [v(s * 0.176, 1.167, 0.001), 0.069, 0.069, sh, "chest", 0.16],
        [v(s * 0.161, 1.192, -0.004), 0.063, 0.059, sh, "chest", 0.46],
        [v(s * 0.16, 1.213, -0.007), 0.026, 0.032, sh, "chest", 0.5],
      ],
      tone,
      14,
    );
    oval(v(s * 0.201, 0.729, 0.213), 0.018, 0.029, 0.019, wr, tone, 8);
  }
  contour(
    0,
    0.011,
    [
      [1.247, 0.027, 0.045, 0, 0.024],
      [1.267, 0.066, 0.072, 0, 0.012],
      [1.301, 0.089, 0.088],
      [1.339, 0.102, 0.099],
      [1.387, 0.108, 0.106],
      [1.43, 0.105, 0.105],
      [1.467, 0.091, 0.09],
      [1.499, 0.054, 0.055],
      [1.51, 0.012, 0.015],
    ],
    "skull",
    tone,
    20,
  );
  for (const s of [-1, 1]) {
    oval(v(s * 0.103, 1.363, 0.006), 0.017, 0.027, 0.014, "skull", tone, 10);
    oval(v(s * 0.038, 1.387, 0.108), 0.013, 0.005, 0.005, "skull", 0x493329, 8);
    oval(v(s * 0.038, 1.401, 0.106), 0.017, 0.005, 0.005, "skull", hair, 8);
  }
  oval(v(0, 1.365, 0.111), 0.018, 0.021, 0.021, "skull", tone, 10);
  const first = xyz.length / 3,
    n = 22;
  color.setHex(hair);
  for (let k = 0; k <= 7; k++) {
    for (let j = 0; j <= n; j++) {
      const theta = (2 * Math.PI * j) / n,
        front = Math.cos(theta),
        variation = id % 4;
      const edge =
        1.402 +
        0.039 * front -
        (0.025 * (1 - front)) / 2 +
        0.011 * Math.sin(theta * 3 + id) * Math.max(0, front);
      const h = edge + ((1.521 - edge) * k) / 7;
      const shape = Math.sqrt(Math.max(0.002, 1 - ((h - 1.383) / 0.139) ** 2));
      const volume =
        1 +
        0.037 * Math.sin(theta * 5 + id) * Math.sin((k / 7) * Math.PI) +
        (variation === 2 ? 0.045 : 0);
      xyz.push(
        0.113 * shape * Math.sin(theta) * volume,
        h,
        0.002 + 0.112 * shape * front * volume,
      );
      rgb.push(color.r, color.g, color.b);
      uv.push(0.5, 0.025);
      joints.push(boneIndex.skull, 0, 0, 0);
      weights.push(1, 0, 0, 0);
      if (k && j) {
        const d = first + k * (n + 1) + j,
          a = d - n - 2;
        index.push(a, a + 1, d, a, d, d - 1);
      }
    }
  }
  if (id % 4 === 1)
    oval(v(0, 1.414, -0.105), 0.054, 0.057, 0.058, "skull", hair, 14);
  if (id % 4 === 3)
    oval(v(0.025, 1.453, -0.097), 0.06, 0.071, 0.057, "skull", hair, 14);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function jerseyTexture(id: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!,
    kit = kits[Math.floor(id / 5)];
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = kit.jersey;
  g.fillRect(0, 0, 512, 234);
  g.strokeStyle = kit.ink;
  g.lineWidth = 4;
  for (const x of [0, 256, 512]) {
    g.beginPath();
    g.moveTo(x - 7, 223);
    g.quadraticCurveTo(x + 13, 150, x + 2, 59);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + 1, 223);
    g.quadraticCurveTo(x + 19, 150, x + 7, 66);
    g.stroke();
  }
  g.fillStyle = kit.ink;
  g.fillRect(0, 214, 512, 4);
  for (const x of [128, 384]) {
    const rear = x === 384;
    g.textAlign = "center";
    g.font = "bold 16px sans-serif";
    g.fillText("NGBL", x, rear ? 55 : 64);
    g.font = `bold ${rear ? 103 : 83}px sans-serif`;
    g.fillText(String(4 + (id % 5)), x, rear ? 154 : 147);
    g.strokeStyle = kit.ink;
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(x, 5, 41, rear ? 10 : 25, 0, 0, Math.PI);
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createAthlete(id: number) {
  const tex = jerseyTexture(id);
  const mat = new T.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    roughness: 0.8,
  });
  const mesh = new T.SkinnedMesh(athleteGeometry(id), mat);
  const bones = Object.fromEntries(
    boneNames.map((name) => {
      const b = new T.Bone();
      b.name = name;
      b.position.copy(origin(name));
      mesh.add(b);
      return [name, b];
    }),
  ) as Record<BoneName, T.Bone>;
  mesh.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(boneNames.map((name) => bones[name]));
  mesh.bind(skeleton);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const points = Object.fromEntries(
    jointNames.map((name) => [name, v()]),
  ) as Record<Joint, T.Vector3>;
  const hips = v(),
    shoulders = v(),
    long = v(),
    left = v(),
    front = v(),
    axis = v(),
    d = v(),
    m = new T.Matrix4();
  const q = new T.Quaternion(),
    invert = new T.Quaternion();
  const links = (["left", "right"] as const)
    .flatMap(
      (s) =>
        [
          [`${s}Hip`, `${s}Knee`, "pelvis"],
          [`${s}Knee`, `${s}Ankle`, "pelvis"],
          [`${s}Shoulder`, `${s}Elbow`, "chest"],
          [`${s}Elbow`, `${s}Wrist`, "chest"],
          [`${s}Wrist`, `${s}Palm`, "chest"],
        ] as const,
    )
    .map(([from, to, parent]) => ({
      from,
      to,
      parent,
      restAxis: rest[to].clone().sub(rest[from]).normalize(),
    }));
  function bodyFrame(
    b: T.Bone,
    pos: T.Vector3,
    x: T.Vector3,
    y: T.Vector3,
    size: number,
  ) {
    long.copy(y).normalize();
    front.crossVectors(x, long).normalize();
    left.crossVectors(long, front).normalize();
    b.position.copy(pos);
    b.quaternion.setFromRotationMatrix(m.makeBasis(left, long, front));
    b.scale.setScalar(size);
  }
  function foot(b: T.Bone, p: T.Vector3, toe: T.Vector3, size: number) {
    front.subVectors(toe, p).normalize();
    left.crossVectors(up, front).normalize();
    long.crossVectors(front, left).normalize();
    // The neutral skeleton's toe points slightly down from the ankle.
    b.position.copy(p);
    b.quaternion
      .setFromRotationMatrix(m.makeBasis(left, long, front))
      .multiply(soleCorrection);
    b.scale.setScalar(size);
  }
  const soleCorrection = new T.Quaternion().setFromAxisAngle(
    v(1, 0, 0),
    -Math.atan2(0.033, 0.16),
  );
  const size =
    (id < 10 ? 1.045 : 0.93) *
    [1, 0.966, 1.036, 0.983, 1.07][id % 5] *
    (1 + 0.014 * (Math.floor(id / 5) % 2));
  return {
    mesh,
    update(frame: Float32Array, offset: number) {
      for (let j = 0; j < jointNames.length; j++)
        points[jointNames[j]].fromArray(frame, offset + 3 * j);
      hips.addVectors(points.leftHip, points.rightHip).multiplyScalar(0.5);
      shoulders
        .addVectors(points.leftShoulder, points.rightShoulder)
        .multiplyScalar(0.5);
      const spine = d.subVectors(shoulders, hips);
      bodyFrame(
        bones.pelvis,
        hips,
        axis.subVectors(points.leftHip, points.rightHip),
        spine,
        size,
      );
      bodyFrame(
        bones.chest,
        shoulders,
        axis.subVectors(points.leftShoulder, points.rightShoulder),
        spine,
        size,
      );
      front.subVectors(points.nose, points.head).normalize();
      left.crossVectors(spine, front).normalize();
      long.crossVectors(front, left).normalize();
      bones.skull.position.copy(points.head);
      bones.skull.quaternion.setFromRotationMatrix(
        m.makeBasis(left, long, front),
      );
      bones.skull.scale.setScalar(size);
      for (const { from, to, parent, restAxis } of links) {
        const b = bones[from],
          base = bones[parent].quaternion;
        invert.copy(base).invert();
        axis
          .subVectors(points[to], points[from])
          .normalize()
          .applyQuaternion(invert);
        b.position.copy(points[from]);
        b.quaternion.copy(base).multiply(q.setFromUnitVectors(restAxis, axis));
        b.scale.setScalar(size);
      }
      foot(bones.leftAnkle, points.leftAnkle, points.leftToe, size);
      foot(bones.rightAnkle, points.rightAnkle, points.rightToe, size);
    },
    dispose() {
      skeleton.dispose();
      mesh.geometry.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}
