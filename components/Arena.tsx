"use client";
import { useLanguage } from "@/components/Language";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import type { Hall } from "@/lib/league";
import type { ArenaView } from "@/lib/arena-renderer";
import { Icon } from "./Icons";

const limitTilt = (radians: number) => Math.max(-0.1, Math.min(0.095, radians));
const turn = Math.PI * 2,
  step = Math.PI / 6;
export function Arena({
  hall,
  onHall,
}: {
  hall: Hall | null;
  onHall: (hall: Hall) => void;
}) {
  const { tr } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ArenaView | null>(null);
  const pins = useRef<Partial<Record<Hall, HTMLButtonElement | null>>>({});
  const angle = useRef(0),
    tilt = useRef(0),
    targetTilt = useRef(0),
    target = useRef(0),
    frame = useRef(0);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    start: number;
    startTilt: number;
    dragged: boolean;
  } | null>(null);
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  const draw = useCallback(
    () => view.current?.draw(angle.current, tilt.current),
    [],
  );
  const stop = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    target.current = angle.current;
    targetTilt.current = tilt.current;
  };
  function animate(to: number, toTilt = targetTilt.current) {
    cancelAnimationFrame(frame.current);
    const start = angle.current,
      startTilt = tilt.current,
      startTime = performance.now();
    target.current = to;
    targetTilt.current = limitTilt(toTilt);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      angle.current = to;
      tilt.current = targetTilt.current;
      frame.current = 0;
      draw();
      return;
    }
    const tick = (t: number) => {
      const progress = Math.min(1, (t - startTime) / 280);
      const eased = 1 - (1 - progress) ** 3;
      angle.current = start + (to - start) * eased;
      tilt.current = startTilt + (targetTilt.current - startTilt) * eased;
      draw();
      frame.current = progress === 1 ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }
  function reset() {
    animate(Math.round(angle.current / turn) * turn, 0);
  }

  useEffect(() => {
    const el = canvas.current!;
    let alive = true;
    function updatePins(positions: Record<Hall, { x: number; y: number }>) {
      const upper = pins.current.Верх,
        main = pins.current.Низ;
      if (!upper || !main) return;
      const dx =
        (Math.abs(positions.Верх.x - positions.Низ.x) * el.clientWidth) / 100;
      const dy =
        (Math.abs(positions.Верх.y - positions.Низ.y) * el.clientHeight) / 100;
      const overlap = (upper.offsetWidth + main.offsetWidth) / 2 + 8 - dx;
      const lift =
        Math.min(1, Math.max(0, overlap / 11)) *
        Math.max(0, Math.max(upper.offsetHeight, main.offsetHeight) + 5 - dy);
      const high = positions.Верх.y < positions.Низ.y ? "Верх" : "Низ";
      for (const key of ["Верх", "Низ"] as const) {
        const pin = pins.current[key]!;
        pin.style.setProperty("--px", positions[key].x + "%");
        pin.style.setProperty("--py", positions[key].y + "%");
        pin.style.setProperty("--lift", (high === key ? lift : 0) + "px");
      }
    }
    function fallback() {
      stop();
      angle.current = 0;
      target.current = 0;
      tilt.current = targetTilt.current = 0;
      for (const p of Object.values(pins.current)) p?.removeAttribute("style");
      setReady(false);
      setFailed(true);
    }
    function lost(e: Event) {
      e.preventDefault();
      view.current?.dispose();
      view.current = null;
      fallback();
    }
    const wood = new Image();
    wood.src = "/scenes/materials/parquet.webp";
    const stone = new Image();
    stone.src = "/scenes/materials/concrete.webp";
    const ambient = new Image();
    ambient.src = "/scenes/materials/ambient.webp";
    const resources = Promise.all([
      import("@/lib/arena-renderer"),
      wood.decode(),
      stone.decode(),
      ambient.decode(),
    ]);
    function initialize() {
      resources
        .then(([{ createArenaView }]) => {
          if (!alive || view.current) return;
          view.current = createArenaView(el, wood, stone, ambient, updatePins);
          draw();
          setFailed(false);
          setReady(true);
        })
        .catch(() => {
          if (alive) fallback();
        });
    }
    initialize();
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", initialize);
    return () => {
      alive = false;
      cancelAnimationFrame(frame.current);
      observer.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", initialize);
      view.current?.dispose();
      view.current = null;
    };
  }, [draw]);
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!ready || !e.isPrimary || e.button !== 0) return;
    stop();
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: angle.current,
      startTilt: tilt.current,
      dragged: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.dragged && Math.hypot(dx, dy) < 4) return;
    if (!g.dragged && e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx))
      return;
    g.dragged = true;
    angle.current = g.start - (dx * turn) / e.currentTarget.clientWidth;
    target.current = angle.current;
    tilt.current = limitTilt(
      g.startTilt + (dy * 0.56) / e.currentTarget.clientHeight,
    );
    targetTilt.current = tilt.current;
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        draw();
      });
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (g.dragged || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) return;
    const b = e.currentTarget.getBoundingClientRect();
    const hit = view.current?.pick(
      (e.clientX - b.left) / b.width,
      (e.clientY - b.top) / b.height,
    );
    if (hit) onHall(hit);
  }
  return (
    <div
      className="arena-stage"
      role="group"
      aria-label={tr("Залы школы BINOM. Интерактивный макет")}
    >
      <div className="arena-viewport">
        <img
          src="/scenes/arena-start.webp"
          className="arena-poster"
          alt={tr("Два баскетбольных зала школы BINOM")}
          width="1224"
          height="720"
          fetchPriority="high"
          draggable={false}
          hidden={ready}
        />
        <canvas
          ref={canvas}
          className={"arena-orbit" + (ready ? " is-ready" : "")}
          title={failed ? undefined : tr("Потяните, чтобы повернуть макет")}
          aria-hidden={failed || undefined}
          role="img"
          aria-label={tr(
            "Макет залов. Потяните для поворота. Стрелки влево и вправо вращают макет, вверх и вниз меняют наклон. Клавиша Home возвращает исходный ракурс.",
          )}
          tabIndex={failed ? -1 : 0}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            gesture.current = null;
          }}
          onLostPointerCapture={() => {
            gesture.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              animate(target.current + (e.key === "ArrowLeft" ? -step : step));
            }
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              animate(
                target.current,
                targetTilt.current + (e.key === "ArrowUp" ? 0.05 : -0.05),
              );
            }
            if (e.key === "Home") {
              e.preventDefault();
              reset();
            }
          }}
        />
        {(["Низ", "Верх"] as Hall[]).map((h) => (
          <button
            key={h}
            ref={(el) => {
              pins.current[h] = el;
            }}
            className={
              "hall-pin " +
              (h === "Верх" ? "pin-upper" : "pin-main") +
              (hall === h ? " selected" : "")
            }
            aria-pressed={hall === h}
            onClick={() => onHall(h)}
            aria-label={
              h === "Верх"
                ? tr("Выбрать малый зал, 3–4 классы")
                : tr("Выбрать основной зал, 5–6 классы")
            }
          >
            <span className="pin-dot" />
            {h === "Верх" ? tr("Малый зал") : tr("Основной зал")}
          </button>
        ))}
      </div>
      {!failed && (
        <div
          className="view-controls"
          role="group"
          aria-label={tr("Поворот макета")}
        >
          <button
            disabled={!ready}
            aria-label={tr("Повернуть макет влево")}
            title={tr("Повернуть влево")}
            onClick={() => animate(target.current - step)}
          >
            ←
          </button>
          <button
            disabled={!ready}
            className="view-main"
            aria-label={tr("Вернуть исходный ракурс")}
            onClick={reset}
          >
            <Icon name="rotate" size={15} />
            {tr("Исходный ракурс")}
          </button>
          <button
            disabled={!ready}
            aria-label={tr("Повернуть макет вправо")}
            title={tr("Повернуть вправо")}
            onClick={() => animate(target.current + step)}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
