"use client";
import { useLanguage } from "@/components/Language";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Hall } from "@/lib/league";
import { atyrauStamp, hallsInSession, type ArenaMode } from "@/lib/tournaments";
import type { ArenaView } from "@/lib/arena-renderer";
import { Icon } from "./Icons";

const limitTilt = (radians: number) => Math.max(-0.1, Math.min(0.095, radians));
const turn = Math.PI * 2,
  step = Math.PI / 6;
export function Arena({
  hall,
  onHall,
  mode,
  stamp,
}: {
  mode: ArenaMode;
  stamp: string;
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
    target = useRef(0);
  const orbit = useRef<{ angle: number; tilt: number; start: number } | null>(
    null,
  );
  const wake = useRef<() => void>(() => {});
  const [inSession, setInSession] = useState(() => hallsInSession(stamp));
  const [reduced, setReduced] = useState(false);
  const [motionChoice, setMotionChoice] = useState<boolean | null>(null);
  const occupied = mode === "demo" || inSession;
  const playing = occupied && (motionChoice ?? !reduced);
  const motion = useRef({ occupied, playing });
  const gameTime = useRef(0);
  const [watchHall, setWatchHall] = useState<Hall | null>(null);
  const camera = useRef({ main: 0, upper: 0 });
  const zoom = useRef<{
    start: number;
    main: number;
    upper: number;
    toMain: number;
    toUpper: number;
  } | null>(null);
  function watch(h: Hall | null) {
    setWatchHall(h);
    const toMain = Number(h === "Низ"),
      toUpper = Number(h === "Верх");
    if (reduced) {
      camera.current = { main: toMain, upper: toUpper };
      zoom.current = null;
    } else {
      zoom.current = {
        ...camera.current,
        start: performance.now(),
        toMain,
        toUpper,
      };
    }
    wake.current();
  }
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
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (mode !== "schedule") return;
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      setInSession(hallsInSession(atyrauStamp()));
      timer = window.setTimeout(sync, 60010 - (Date.now() % 60000));
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [mode]);
  useEffect(() => {
    motion.current = { occupied, playing };
    if (!occupied) {
      gameTime.current = 0;
      zoom.current = null;
      camera.current = { main: 0, upper: 0 };
      setWatchHall(null);
    }
    wake.current();
  }, [occupied, playing]);
  function stopOrbit() {
    orbit.current = null;
    target.current = angle.current;
    targetTilt.current = tilt.current;
  }
  function animate(to: number, toTilt = targetTilt.current) {
    target.current = to;
    targetTilt.current = limitTilt(toTilt);
    if (reduced) {
      angle.current = to;
      tilt.current = targetTilt.current;
      orbit.current = null;
    } else
      orbit.current = {
        angle: angle.current,
        tilt: tilt.current,
        start: performance.now(),
      };
    wake.current();
  }
  function reset() {
    if (watchHall) watch(null);
    animate(Math.round(angle.current / turn) * turn, 0);
  }

  useEffect(() => {
    const el = canvas.current!;
    let alive = true;
    let visible = true,
      dirty = true,
      frame = 0,
      lastTick: number | null = null,
      lastPaint = 0;
    function schedule() {
      if (alive && visible && !document.hidden && view.current && !frame)
        frame = requestAnimationFrame(tick);
    }
    function invalidate() {
      dirty = true;
      schedule();
    }
    function sleep() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTick = null;
    }
    function tick(now: number) {
      frame = 0;
      if (!view.current || !visible || document.hidden) {
        lastTick = null;
        return;
      }
      const { occupied, playing } = motion.current;
      if (playing && lastTick !== null)
        gameTime.current += (now - lastTick) / 1000;
      lastTick = playing ? now : null;
      const tween = orbit.current;
      if (tween) {
        const progress = Math.min(1, (now - tween.start) / 280),
          eased = 1 - (1 - progress) ** 3;
        angle.current = tween.angle + (target.current - tween.angle) * eased;
        tilt.current = tween.tilt + (targetTilt.current - tween.tilt) * eased;
        if (progress === 1) orbit.current = null;
      }
      const framing = zoom.current;
      if (framing) {
        const t = Math.min(1, (now - framing.start) / 600),
          eased = t * t * (3 - 2 * t);
        camera.current.main =
          framing.main + (framing.toMain - framing.main) * eased;
        camera.current.upper =
          framing.upper + (framing.toUpper - framing.upper) * eased;
        if (t === 1) zoom.current = null;
      }
      if (
        dirty ||
        tween ||
        framing ||
        (playing && now - lastPaint >= 1000 / 60 - 1)
      ) {
        view.current.draw(
          angle.current,
          tilt.current,
          occupied ? gameTime.current : null,
          camera.current.main,
          camera.current.upper,
        );
        lastPaint = now;
        dirty = false;
      }
      if (playing || orbit.current || zoom.current) schedule();
    }
    function visibility() {
      if (!visible || document.hidden) sleep();
      else invalidate();
    }
    wake.current = invalidate;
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
      sleep();
      stopOrbit();
      angle.current = 0;
      target.current = 0;
      tilt.current = targetTilt.current = 0;
      for (const p of Object.values(pins.current)) p?.removeAttribute("style");
      zoom.current = null;
      camera.current = { main: 0, upper: 0 };
      setWatchHall(null);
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
      import("@/lib/arena-renderer").then(async (mod) => ({
        createArenaView: mod.createArenaView,
        motionData: await mod.loadSchoolMotion(),
      })),
      wood.decode(),
      stone.decode(),
      ambient.decode(),
    ]);
    function initialize() {
      resources
        .then(([{ createArenaView, motionData }]) => {
          if (!alive || view.current) return;
          view.current = createArenaView(
            el,
            wood,
            stone,
            ambient,
            updatePins,
            motionData,
          );
          view.current.draw(
            angle.current,
            tilt.current,
            motion.current.occupied ? gameTime.current : null,
          );
          invalidate();
          setFailed(false);
          setReady(true);
        })
        .catch(() => {
          if (alive) fallback();
        });
    }
    initialize();
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibility();
    });
    intersection.observe(el);
    document.addEventListener("visibilitychange", visibility);
    const observer = new ResizeObserver(invalidate);
    observer.observe(el);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", initialize);
    return () => {
      alive = false;
      sleep();
      wake.current = () => {};
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", initialize);
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!ready || !e.isPrimary || e.button !== 0) return;
    stopOrbit();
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
    wake.current();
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
      data-close={watchHall ? "true" : undefined}
      role="group"
      aria-label={tr(
        occupied && mode === "demo"
          ? "Залы школы BINOM. Демонстрационная игра школьников на двух площадках."
          : "Залы школы BINOM. Интерактивный макет",
      )}
    >
      <div className="arena-viewport">
        <img
          src={
            occupied
              ? failed && playing
                ? "/scenes/arena-game-players.webp"
                : "/scenes/arena-game-start.webp"
              : "/scenes/arena-start.webp"
          }
          className={
            "arena-poster" +
            (occupied && failed && playing ? " arena-fallback-motion" : "")
          }
          alt={tr(
            occupied
              ? "Школьники играют в баскетбол в двух залах школы BINOM"
              : "Два баскетбольных зала школы BINOM",
          )}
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
            if (e.key === "Escape" && watchHall) watch(null);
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
            aria-controls="matches"
            onClick={() => onHall(h)}
            aria-label={
              h === "Верх"
                ? tr("Малый зал, перейти к расписанию 3–4 классов")
                : tr("Основной зал, перейти к расписанию 5–6 классов")
            }
          >
            <span className="pin-dot" />
            {h === "Верх" ? tr("Малый зал") : tr("Основной зал")}
          </button>
        ))}
      </div>
      {ready && occupied && (
        <div className="arena-camera-tools">
          {watchHall && (
            <select
              aria-label={tr("Зал для крупного плана")}
              value={watchHall}
              onChange={(e) => watch(e.target.value as Hall)}
            >
              <option value="Низ">{tr("Основной зал")}</option>
              <option value="Верх">{tr("Малый зал")}</option>
            </select>
          )}
          <button
            type="button"
            aria-pressed={!!watchHall}
            onClick={() => watch(watchHall ? null : (hall ?? "Низ"))}
          >
            <Icon name={watchHall ? "zoomOut" : "zoomIn"} size={15} />
            {tr(watchHall ? "Общий вид" : "Крупный план")}
          </button>
        </div>
      )}
      {occupied && (
        <div className="view-controls game-controls">
          <button
            type="button"
            disabled={!ready && !failed}
            onClick={() => setMotionChoice(!playing)}
            aria-label={tr(
              playing
                ? "Приостановить игру на макете"
                : "Включить игру на макете",
            )}
            title={tr(
              playing
                ? "Приостановить игру на макете"
                : "Включить игру на макете",
            )}
          >
            <Icon name={playing ? "pause" : "play"} size={14} />
            {tr(mode === "demo" ? "Демо-игра" : "Игра в залах")}
          </button>
        </div>
      )}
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
            <span className="view-reset-label">{tr("Исходный ракурс")}</span>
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
