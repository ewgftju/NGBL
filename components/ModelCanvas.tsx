"use client";
import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { academyModel, arenaModel, jerseyModel } from "@/lib/models";
import type { Hall } from "@/lib/league";
export type SceneKind = "arena" | "jersey" | "academy";
type Props = {
  kind: SceneKind;
  kit?: number;
  name?: string;
  step?: number;
  angle?: { value: number; key: number };
  onReady: () => void;
  onError: () => void;
  onPick?: (h: Hall) => void;
  onPin?: (h: Hall, x: number, y: number) => void;
};
export default function ModelCanvas(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    const el = host.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      latest.current.onError();
      return;
    }
    const scene = new T.Scene();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    const dom = renderer.domElement;
    dom.setAttribute("aria-hidden", "true");
    const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.05, 200);
    const controls = new OrbitControls(camera, dom);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.14;
    controls.rotateSpeed = 0.72;
    const { kind, kit = 0, name = "NGBL" } = props;
    const light = document.documentElement.dataset.theme === "light";
    const arena = kind === "arena" ? arenaModel(light) : null,
      academy = kind === "academy" ? academyModel() : null;
    const root = arena?.root ?? academy?.root ?? jerseyModel(kit, name);
    scene.add(root);
    const target = kind === "arena" ? 0.25 : kind === "academy" ? 0.55 : 0.15;
    const pos =
      kind === "arena"
        ? new T.Vector3(5.5, 18.8, 27)
        : kind === "academy"
          ? new T.Vector3(5.8, 10.7, 16)
          : new T.Vector3(-2.2, 0.58, 6.2);
    camera.position.copy(pos);
    controls.target.set(0, target, 0);
    controls.minPolarAngle = kind === "jersey" ? Math.PI * 0.32 : 0.26;
    controls.maxPolarAngle =
      kind === "jersey" ? Math.PI * 0.66 : Math.PI * 0.44;
    controls.update();
    const hemi = new T.HemisphereLight(0xfffcf4, 0x9b9a94, 1.52);
    scene.add(hemi);
    const key = new T.DirectionalLight(0xffefdb, 2.4);
    key.position.set(-9, 21, 14);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const sc = key.shadow.camera;
    sc.left = -18;
    sc.right = 18;
    sc.top = 18;
    sc.bottom = -18;
    key.shadow.bias = -0.0007;
    scene.add(key);
    const rim = new T.DirectionalLight(0xdce6ed, 0.85);
    rim.position.set(9, 4, -9);
    scene.add(rim);
    const plane = new T.Mesh(
      new T.PlaneGeometry(75, 75),
      new T.ShadowMaterial({ opacity: light ? 0.16 : 0.25 }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y =
      kind === "jersey" ? -2.12 : kind === "arena" ? -0.75 : -0.45;
    plane.receiveShadow = true;
    scene.add(plane);
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const ratio = w / h;
      const v =
        kind === "jersey"
          ? 4.65
          : kind === "arena"
            ? Math.max(16.8, 28.6 / ratio)
            : Math.max(9.4, 14.8 / ratio);
      camera.top = v / 2;
      camera.bottom = -v / 2;
      camera.left = (-v * ratio) / 2;
      camera.right = (v * ratio) / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    let alive = true,
      visible = true,
      frame = 0,
      lastKey = -1,
      first = true;
    const visibility = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
    });
    visibility.observe(el);
    const ray = new T.Raycaster();
    let startX = 0,
      startY = 0;
    function down(e: PointerEvent) {
      startX = e.clientX;
      startY = e.clientY;
    }
    function up(e: PointerEvent) {
      if (!arena || Math.hypot(e.clientX - startX, e.clientY - startY) > 6)
        return;
      const b = dom.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          1 - ((e.clientY - b.top) / b.height) * 2,
        ),
        camera,
      );
      let obj: T.Object3D | null =
        ray.intersectObjects(root.children, true)[0]?.object ?? null;
      while (obj) {
        if (obj.userData.hall) {
          latest.current.onPick?.(obj.userData.hall);
          return;
        }
        obj = obj.parent;
      }
    }
    const lost = (e: Event) => {
      e.preventDefault();
      latest.current.onError();
    };
    dom.addEventListener("webglcontextlost", lost);
    dom.addEventListener("pointerdown", down);
    dom.addEventListener("pointerup", up);
    function draw() {
      if (!alive) return;
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      const current = latest.current,
        command = current.angle;
      if (command && command.key !== lastKey) {
        lastKey = command.key;
        const polar = new T.Spherical().setFromVector3(
          pos.clone().sub(controls.target),
        );
        polar.theta += command.value;
        camera.position.copy(
          new T.Vector3().setFromSpherical(polar).add(controls.target),
        );
        controls.update();
      }
      if (academy)
        academy.setStep(
          current.step ?? 0,
          first ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
      controls.update();
      renderer.render(scene, camera);
      if (arena)
        for (const marker of arena.centers) {
          const proj = marker.point.clone().project(camera);
          current.onPin?.(marker.hall, (proj.x + 1) * 50, (1 - proj.y) * 50);
        }
      if (first) {
        first = false;
        current.onReady();
      }
    }
    draw();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      controls.dispose();
      dom.removeEventListener("webglcontextlost", lost);
      dom.removeEventListener("pointerdown", down);
      dom.removeEventListener("pointerup", up);
      const mats = new Set<T.Material>();
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Line) {
          obj.geometry?.dispose();
          const materials = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          materials.forEach((m: T.Material) => mats.add(m));
        }
      });
      for (const m of mats) {
        const mapped = m as T.MeshStandardMaterial;
        mapped.map?.dispose();
        m.dispose();
      }
      renderer.dispose();
      dom.remove();
    };
  }, [props.kind, props.kit, props.name]);
  return <div ref={host} className="model-canvas" />;
}
