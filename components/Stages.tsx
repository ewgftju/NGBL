"use client";
import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { Icon } from "./Icons";
import type { Team } from "@/lib/league";
import { kitColors } from "@/lib/league";
const Canvas = dynamic(() => import("./ModelCanvas"), { ssr: false });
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
