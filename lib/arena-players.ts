import * as T from "three";
import { courts } from "./arena-geometry";
import { createAthlete } from "./arena-athlete";
import {
  ballRadius,
  courtChannels,
  playerChannels,
  type SchoolMotion,
} from "./arena-game";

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

export function createSchoolGames(motion: SchoolMotion) {
  const root = new T.Group(),
    leather = ballTexture();
  const balls = new T.InstancedMesh(
    new T.SphereGeometry(ballRadius, 20, 14),
    new T.MeshStandardMaterial({ map: leather, roughness: 0.7 }),
    2,
  );
  const contact = paintedTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, "rgba(44,29,18,.54)");
    g.addColorStop(0.4, "rgba(54,35,22,.34)");
    g.addColorStop(1, "rgba(54,35,22,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: contact,
      transparent: true,
      depthWrite: false,
    }),
    62,
  );
  for (const batch of [balls, shadows]) {
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(batch);
  }
  const matches = [courts.Низ, courts.Верх].map((court, i) => {
    const players = Array.from({ length: 10 }, (_, j) => {
      const a = createAthlete(i * 10 + j);
      a.mesh.position.set(court.x, court.floor, court.z);
      root.add(a.mesh);
      return a;
    });
    return {
      court,
      players,
      frame: new Float32Array(courtChannels),
      center: new T.Vector3(court.x, court.floor + 1, court.z),
    };
  });
  const transform = new T.Object3D();
  let shadowCount = 0;
  function shadow(x: number, y: number, z: number, w: number, h: number) {
    transform.position.set(x, y, z);
    transform.rotation.set(-Math.PI / 2, 0, -0.52);
    transform.scale.set(w, h, 1);
    transform.updateMatrix();
    shadows.setMatrixAt(shadowCount++, transform.matrix);
  }
  function update(seconds: number | null) {
    root.visible = seconds !== null;
    if (seconds === null) return;
    shadowCount = 0;
    for (let index = 0; index < matches.length; index++) {
      const { court, players, frame, center } = matches[index];
      motion.sample(index, seconds, frame, center);
      let cx = 0,
        cz = 0;
      for (let n = 0; n < 10; n++) {
        const at = n * playerChannels;
        players[n].update(frame, at);
        const x = (frame[at] + frame[at + 12]) / 2,
          z = (frame[at + 2] + frame[at + 14]) / 2;
        cx += x;
        cz += z;
        const lift = Math.min(frame[at + 7], frame[at + 19]);
        shadow(
          court.x + x + 0.11,
          court.floor + 0.009,
          court.z + z - 0.06,
          0.62 + lift * 0.22,
          0.88 + lift * 0.29,
        );
        for (const a of [at + 6, at + 18]) {
          const s = Math.max(0.13, 0.31 - 0.37 * frame[a + 1]);
          shadow(
            court.x + frame[a] + 0.01,
            court.floor + 0.014,
            court.z + frame[a + 2] + 0.03,
            s,
            s * 1.24,
          );
        }
      }
      const at = 10 * playerChannels,
        x = frame[at],
        y = frame[at + 1],
        z = frame[at + 2];
      transform.position.set(court.x + x, court.floor + y, court.z + z);
      transform.rotation.set(
        (seconds * 2 * Math.PI * 23) / 28,
        index * 2.1 + (seconds * Math.PI) / 2,
        -0.36,
      );
      transform.scale.setScalar(1);
      transform.updateMatrix();
      balls.setMatrixAt(index, transform.matrix);
      const s = 0.25 + Math.min(3, y) * 0.13;
      shadow(
        court.x + x + 0.06,
        court.floor + 0.016,
        court.z + z - 0.025,
        s,
        s,
      );
      center.set(
        court.x + 0.053 * cx + 0.36 * center.x,
        court.floor + 0.95,
        court.z + 0.052 * cz + 0.4 * center.z,
      );
    }
    shadows.instanceMatrix.needsUpdate =
      balls.instanceMatrix.needsUpdate = true;
  }
  return {
    root,
    update,
    centers: matches.map((m) => m.center),
    dispose() {
      for (const m of matches) for (const player of m.players) player.dispose();
      for (const batch of [balls, shadows]) {
        batch.dispose();
        batch.geometry.dispose();
        batch.material.dispose();
      }
      contact.dispose();
      leather.dispose();
    },
  };
}
