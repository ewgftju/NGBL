import * as T from "three";
import { floorPoint, hallAnchors, makeArena, photo } from "./arena-geometry";
import type { Hall } from "./league";

export interface ArenaView {
  draw(angle: number): void;
  pick(x: number, y: number): Hall | null;
  dispose(): void;
}

function setLens(camera: T.PerspectiveCamera, zoom: number) {
  const { width, height, cx, cy, focal } = photo;
  const x = width / 2 + (cx - width / 2) * zoom;
  const y = height / 2 + (cy - height / 2) * zoom;
  const scale = camera.near / (focal * zoom);
  camera.projectionMatrix.makePerspective(
    -x * scale,
    (width - x) * scale,
    y * scale,
    (y - height) * scale,
    camera.near,
    camera.far,
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

export function createArenaView(
  canvas: HTMLCanvasElement,
  artwork: HTMLImageElement,
  revealedSurfaces: HTMLImageElement,
  onPins: (positions: Record<Hall, T.Vector2>) => void,
): ArenaView {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene();
  const { root, courtAreas, outline, textures } = makeArena(artwork);
  scene.add(root);
  scene.add(new T.HemisphereLight(0xfff1d9, 0x858277, 1.45));
  const sun = new T.DirectionalLight(0xffe9ca, 1.65);
  sun.position.set(-8, 18, 6);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xd5dedd, 0.8);
  rim.position.set(8, 12, -28);
  scene.add(rim);
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(35, 1, 6, 90);
  camera.position.set(0, photo.eye, 0);
  camera.updateMatrixWorld();
  setLens(camera, 1);
  const refMatrix = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const photograph = new T.Texture(artwork);
  photograph.colorSpace = T.SRGBColorSpace;
  photograph.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  photograph.needsUpdate = true;

  const repairs = new T.Texture(revealedSurfaces);
  repairs.colorSpace = T.SRGBColorSpace;
  repairs.anisotropy = photograph.anisotropy;
  repairs.needsUpdate = true;

  // Bake visibility once from the source camera. Only the first surface that the
  // photograph actually saw receives its colour. Reveals and reverse faces have
  // their own architectural materials when the visitor walks around the model.
  const depthTarget = new T.WebGLRenderTarget(1536, 820, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  depthTarget.depthTexture = new T.DepthTexture(1536, 820, T.UnsignedIntType);
  const depthPass = new T.MeshDepthMaterial({ side: T.DoubleSide });
  const meshes = root.children as T.Mesh<
    T.BufferGeometry,
    T.MeshLambertMaterial
  >[];
  for (const m of meshes)
    m.visible = !m.material.transparent && !m.material.userData.equipment;
  scene.overrideMaterial = depthPass;
  renderer.setRenderTarget(depthTarget);
  renderer.render(scene, camera);
  scene.overrideMaterial = null;
  renderer.setRenderTarget(null);
  for (const m of meshes) {
    m.visible = true;
    if (m.material.transparent || m.material.userData.equipment) continue;
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.revealedImage = { value: repairs };
      shader.uniforms.referenceImage = { value: photograph };
      shader.uniforms.referenceDepth = { value: depthTarget.depthTexture };
      shader.uniforms.referenceView = { value: refMatrix };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `
        #include <common>
        uniform mat4 referenceView;
        varying vec4 photoClip;
        varying vec3 photoPosition;
      `,
        )
        .replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        photoPosition = (modelMatrix * vec4(transformed,1.)).xyz;
        photoClip = referenceView * vec4(photoPosition,1.);
      `,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `
        #include <common>
        uniform sampler2D revealedImage;
        uniform sampler2D referenceImage;
        uniform sampler2D referenceDepth;
        varying vec4 photoClip;
        varying vec3 photoPosition;
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        vec3 ref = photoClip.xyz / photoClip.w * .5 + .5;
        vec4 original = texture2D(referenceImage, ref.xy);
        vec4 underEquipment = texture2D(revealedImage, ref.xy);
        original.rgb = mix(original.rgb, underEquipment.rgb, underEquipment.a);
        float nearest = texture2D(referenceDepth, ref.xy).x;
        float slope = min(.0009, fwidth(ref.z));
        float visible = 1. - smoothstep(.00028 + slope, .00085 + slope, ref.z - nearest);
        vec3 toRef = normalize(mat3(viewMatrix) * (vec3(0.,13.2,0.) - photoPosition));
        float incidence = dot(normal,toRef);
        float facing = smoothstep(.028, .22, incidence);
        float weight = visible * facing * original.a * step(0.,ref.x)*step(ref.x,1.)*step(0.,ref.y)*step(ref.y,1.);
        outgoingLight = mix(outgoingLight, original.rgb, weight);
        #include <opaque_fragment>
      `,
        );
    };
  }
  const pivot = floorPoint(390, 208, 0.65).setY(0);
  const axis = new T.Vector3(0, 1, 0);
  const offset = new T.Vector3(-pivot.x, photo.eye, -pivot.z);
  const projected = new T.Vector3();
  const hallKeys = Object.keys(hallAnchors) as Hall[];
  const pinPositions = { Верх: new T.Vector2(), Низ: new T.Vector2() };
  const footprints = hallKeys.map((hall) => ({
    hall,
    points: courtAreas[hall].map(([u, v]) => floorPoint(u, v).setY(0.025)),
  }));
  function bounds() {
    const box = new T.Box2();
    const pt = new T.Vector2();
    for (const v of outline) {
      projected.copy(v).project(camera);
      box.expandByPoint(pt.set(projected.x, projected.y));
    }
    return {
      center: box.getCenter(new T.Vector2()),
      size: box.getSize(new T.Vector2()),
    };
  }
  const initialBounds = bounds();
  const size = new T.Vector2();
  let dpr = 0;
  function draw(angle: number) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.getSize(size);
    if (
      ratio !== dpr ||
      size.x !== canvas.clientWidth ||
      size.y !== canvas.clientHeight
    ) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      dpr = ratio;
    }
    camera.position.copy(offset).applyAxisAngle(axis, angle).add(pivot);
    camera.rotation.set(0, angle, 0);
    camera.updateMatrixWorld();
    setLens(camera, 1);
    const current = bounds();
    const zoom = Math.min(
      initialBounds.size.x / current.size.x,
      initialBounds.size.y / current.size.y,
      1.4,
    );
    setLens(camera, zoom);
    camera.projectionMatrix.elements[8] -=
      initialBounds.center.x - current.center.x * zoom;
    camera.projectionMatrix.elements[9] -=
      initialBounds.center.y - current.center.y * zoom;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.render(scene, camera);
    for (const h of hallKeys) {
      projected.copy(hallAnchors[h]).project(camera);
      pinPositions[h].set((projected.x + 1) * 50, (1 - projected.y) * 50);
    }
    onPins(pinPositions);
  }
  const ray = new T.Raycaster(),
    ground = new T.Plane(axis, -0.025),
    point = new T.Vector3();
  function pick(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera);
    if (!ray.ray.intersectPlane(ground, point)) return null;
    for (const { hall, points } of footprints) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i],
          b = points[j];
        if (
          a.z > point.z !== b.z > point.z &&
          point.x < ((b.x - a.x) * (point.z - a.z)) / (b.z - a.z) + a.x
        )
          inside = !inside;
      }
      if (inside) return hall;
    }
    return null;
  }
  return {
    draw,
    pick,
    dispose() {
      for (const m of meshes) {
        m.geometry.dispose();
        m.material.dispose();
      }
      for (const tex of textures) tex.dispose();
      photograph.dispose();
      repairs.dispose();
      depthPass.dispose();
      depthTarget.dispose();
      renderer.dispose();
    },
  };
}
