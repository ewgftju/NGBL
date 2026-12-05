"use client";
import dynamic from "next/dynamic";
import { useRef, useState, useEffect } from "react";
import { Icon } from "./Icons";
import type { Hall, Team } from "@/lib/league";
import { kitColors } from "@/lib/league";
const Canvas = dynamic(() => import("./ModelCanvas"), { ssr: false });
export function Arena({
  hall,
  onHall,
}: {
  hall: Hall | null;
  onHall: (h: Hall) => void;
}) {
  const [enabled, setEnabled] = useState(false),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [command, setCommand] = useState({ value: 0, key: 0 });
  const pins = useRef<Partial<Record<Hall, HTMLButtonElement | null>>>({});
  const start = useRef<{ x: number; y: number } | null>(null);
  function toggle() {
    if (enabled) {
      setReady(false);
      setEnabled(false);
    } else {
      setFailed(false);
      setCommand({ value: 0, key: 0 });
      setEnabled(true);
    }
  }
  function orient(delta: number) {
    setCommand((c) => ({ value: c.value + delta, key: c.key + 1 }));
  }
  return (
    <div
      className={"arena-stage" + (ready ? " live-model" : "")}
      aria-label="Интерактивный макет двух залов"
    >
      <div
        className="poster-area"
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (
            start.current &&
            !enabled &&
            !failed &&
            Math.abs(e.clientX - start.current.x) > 16 &&
            Math.abs(e.clientY - start.current.y) < 20
          ) {
            start.current = null;
            toggle();
          }
        }}
        onPointerUp={() => {
          start.current = null;
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        <img
          className="arena-poster"
          src="/scenes/arena.webp"
          alt="Объёмный макет двух баскетбольных залов"
          fetchPriority="high"
          width="1220"
          height="652"
          draggable="false"
        />
      </div>
      {enabled && !failed && (
        <Canvas
          kind="arena"
          angle={command}
          onReady={() => setReady(true)}
          onError={() => {
            setFailed(true);
            setReady(false);
            setEnabled(false);
          }}
          onPick={onHall}
          onPin={(key, x, y) => {
            const p = pins.current[key];
            if (p) {
              p.style.setProperty("--px", x + "%");
              p.style.setProperty("--py", y + "%");
            }
          }}
        />
      )}
      {(["Верх", "Низ"] as Hall[]).map((h) => (
        <button
          key={h}
          ref={(e) => {
            pins.current[h] = e;
          }}
          className={
            "hall-pin pin-" +
            (h === "Верх" ? "a" : "b") +
            (hall === h ? " selected" : "")
          }
          aria-label={"Выбрать площадку «" + h + "»"}
          aria-pressed={hall === h}
          onClick={() => onHall(h)}
        >
          <span className="pin-dot" />
          {h}
        </button>
      ))}
      <div className="view-controls">
        {enabled && (
          <>
            <button
              onClick={() => orient(-0.42)}
              aria-label="Повернуть макет влево"
            >
              ←
            </button>
            <button
              onClick={() => orient(0.42)}
              aria-label="Повернуть макет вправо"
            >
              →
            </button>
          </>
        )}
        {!failed && (
          <button onClick={toggle} className="view-main">
            <Icon name="rotate" size={16} />
            {enabled ? (ready ? "К обзору" : "Загрузка…") : "Вращать макет"}
          </button>
        )}
        {failed && <span className="model-note">Обзор залов</span>}
      </div>
    </div>
  );
}
export function Jersey({ team }: { team: Team }) {
  const [angle, setAngle] = useState({ value: 0, key: 0 }),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [back, setBack] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!interactive) return;
    let active = true;
    document.fonts.load("16px Molot").finally(() => {
      if (active) setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [interactive]);
  const turn = (rear: boolean) => {
    setInteractive(true);
    setBack(rear);
    setAngle((a) => ({ value: rear ? Math.PI : 0, key: a.key + 1 }));
  };
  return (
    <div className="jersey-stage">
      <div
        className="jersey-halo"
        style={{ "--kit": kitColors[team.kit] } as React.CSSProperties}
      />
      {!ready &&
        (!back ? (
          <img
            className="jersey-fallback"
            src={"/kits/kit-" + team.kit + ".webp"}
            alt={"Форма команды " + team.name}
          />
        ) : (
          <div
            className="shirt-back"
            style={{ backgroundColor: kitColors[team.kit] }}
          >
            <b>{team.name}</b>
            <strong>10</strong>
          </div>
        ))}
      {interactive && loaded && !failed && (
        <Canvas
          kind="jersey"
          kit={team.kit}
          name={team.name}
          angle={angle}
          onReady={() => setReady(true)}
          onError={() => {
            setFailed(true);
            setReady(false);
          }}
        />
      )}
      <div className="jersey-controls">
        <button
          onClick={() => {
            setInteractive(!interactive);
            setReady(false);
            setBack(false);
            setAngle({ value: 0, key: angle.key + 1 });
          }}
          aria-pressed={interactive}
        >
          <Icon name="rotate" size={16} />
          {interactive ? "Фото формы" : "Вращать 360°"}
        </button>
        <button
          hidden={!interactive}
          aria-pressed={!back}
          onClick={() => turn(false)}
        >
          Спереди
        </button>
        <button
          hidden={!interactive}
          aria-pressed={back}
          onClick={() => turn(true)}
        >
          Сзади
        </button>
      </div>
    </div>
  );
}
export function Tactics({ step }: { step: number }) {
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  return (
    <div
      className="tactics-scene"
      aria-label={"Тактическая доска, шаг " + (step + 1)}
    >
      {!ready && (
        <div className={"tactics-fallback pos-" + step}>
          <i className="half-circle" />
          <i className="lane" />
          <span className="token player" />
          <span className="token partner" />
          <span className="ball" />
        </div>
      )}
      {!failed && (
        <Canvas
          kind="academy"
          step={step}
          onReady={() => setReady(true)}
          onError={() => {
            setFailed(true);
            setReady(false);
          }}
        />
      )}
      {ready && (
        <span className="orbit-hint">
          <Icon name="rotate" size={16} /> Вращайте доску
        </span>
      )}
    </div>
  );
}
