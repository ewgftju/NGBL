import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { courts, makeArena } from "./arena-geometry";
import { createSchoolGames } from "./arena-players";
import type { SchoolMotion } from "./arena-game";
export { loadSchoolMotion } from "./arena-game";
import type { Hall } from "./league";

export interface ArenaView {
  draw(
    angle: number,
    tilt: number,
    gameTime: number | null,
    main?: number,
    upper?: number,
  ): void;
  pick(x: number, y: number): Hall | null;
  dispose(): void;
}

// A single lens, pivot and orbit radius apply on every side of the building.
// Resize changes the lens only when the viewport is narrower than the design.
const focus = new T.Vector3(-0.38, -1.16, 0.14);
const radius = 77;
const elevation = (31 * Math.PI) / 180;
const startingAzimuth = (16 * Math.PI) / 180;

export function createArenaView(
  canvas: HTMLCanvasElement,
  wood: HTMLImageElement,
  stone: HTMLImageElement,
  ambient: HTMLImageElement,
  onPins: (positions: Record<Hall, T.Vector2>) => void,
  motion: SchoolMotion,
): ArenaView {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.99;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new T.Scene();
  const environment = new RoomEnvironment();
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromScene(environment, 0.035, 0.1, 60);
  environment.dispose();
  generator.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.31;

  const { root, textures } = makeArena(
    wood,
    stone,
    ambient,
    Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  );
  const games = createSchoolGames(motion);
  scene.add(root, games.root);
  scene.add(new T.HemisphereLight(0xf2f2e8, 0x77776d, 0.78));
  const key = new T.DirectionalLight(0xffe4b9, 2.34);
  key.position.set(-18, 27, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -22,
    right: 22,
    top: 24,
    bottom: -22,
    near: 1,
    far: 73,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.024;
  key.shadow.bias = -0.00018;
  key.shadow.radius = 4.0;
  scene.add(key, key.target);
  const fill = new T.DirectionalLight(0xd1e4fa, 0.57);
  fill.position.set(13, 14, -19);
  scene.add(fill);
  const ground = new T.Mesh(
    new T.PlaneGeometry(84, 84),
    new T.ShadowMaterial({ opacity: 0.22, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.758;
  ground.receiveShadow = true;
  scene.add(ground);
  renderer.shadowMap.needsUpdate = true;

  const camera = new T.PerspectiveCamera(20, 1, 1, 145);
  const anchors: Record<Hall, T.Vector3> = {
    Низ: new T.Vector3(
      courts.Низ.x,
      courts.Низ.floor + 0.04,
      courts.Низ.z - 0.43,
    ),
    Верх: new T.Vector3(
      courts.Верх.x,
      courts.Верх.floor + 0.04,
      courts.Верх.z - 0.43,
    ),
  };
  const positions = { Низ: new T.Vector2(), Верх: new T.Vector2() };
  const projected = new T.Vector3(),
    size = new T.Vector2();
  let dpr = 0;
  const pivot = new T.Vector3();
  let lastMain = 0,
    lastUpper = 0;
  let lastAngle = NaN,
    lastTilt = NaN,
    lastGameTime: number | null | undefined;
  function draw(
    angle: number,
    tilt: number,
    gameTime: number | null,
    main = 0,
    upper = 0,
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.getSize(size);
    const resized = ratio !== dpr || w !== size.x || h !== size.y;
    if (resized) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov =
        2 *
        T.MathUtils.radToDeg(
          Math.atan(
            Math.tan(T.MathUtils.degToRad(10.9)) *
              Math.max(1, 1.62 / camera.aspect),
          ),
        );
      camera.updateProjectionMatrix();
      dpr = ratio;
    }
    const zoom = main + upper;
    const advanced = gameTime !== lastGameTime;
    if (advanced) {
      games.update(gameTime);
      lastGameTime = gameTime;
    }
    const moved =
      resized ||
      angle !== lastAngle ||
      tilt !== lastTilt ||
      main !== lastMain ||
      upper !== lastUpper ||
      (zoom > 0 && advanced);
    if (moved) {
      const yaw = startingAzimuth + angle,
        pitch = elevation + tilt + 0.25 * zoom;
      const phone = T.MathUtils.clamp((640 - w) / 220, 0, 1);
      const distance =
        radius - main * (49 + 7 * phone) - upper * (52 + 6 * phone);
      const horizontal = distance * Math.cos(pitch);
      pivot
        .copy(focus)
        .multiplyScalar(1 - zoom)
        .addScaledVector(games.centers[0], main)
        .addScaledVector(games.centers[1], upper);
      camera.position.set(
        pivot.x + horizontal * Math.sin(yaw),
        pivot.y + distance * Math.sin(pitch),
        pivot.z + horizontal * Math.cos(yaw),
      );
      camera.lookAt(pivot);
      camera.updateMatrixWorld();
      lastAngle = angle;
      lastTilt = tilt;
      lastMain = main;
      lastUpper = upper;
    }
    renderer.render(scene, camera);
    if (!moved || zoom > 0) return;
    for (const hall of ["Низ", "Верх"] as const) {
      projected.copy(anchors[hall]).project(camera);
      positions[hall].set((1 + projected.x) * 50, (1 - projected.y) * 50);
    }
    onPins(positions);
  }

  const ray = new T.Raycaster();
  // The two parquet surfaces are the hit areas, even through a hoop or window.
  const floors = root.children.filter((object) => object.userData.hall);
  return {
    draw,
    pick(x, y) {
      ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera);
      const hit = ray.intersectObjects(floors, false)[0];
      return (hit?.object.userData.hall as Hall | undefined) ?? null;
    },
    dispose() {
      games.dispose();
      root.traverse((object) => {
        if (object instanceof T.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      ground.geometry.dispose();
      ground.material.dispose();
      key.shadow.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
