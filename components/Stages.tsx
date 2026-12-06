"use client";
import { useLanguage } from "@/components/Language";
import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { Icon } from "./Icons";
import type { Team } from "@/lib/league";
import { kitColors } from "@/lib/league";
import type { Diagram } from "@/lib/play-diagram";
import PlayBoardPlan from "./PlayBoardPlan";
const Canvas = dynamic(() => import("./ModelCanvas"), { ssr: false });
export function Jersey({ team }: { team: Team }) {
  const { tr } = useLanguage();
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
            alt={tr("Форма команды {team}", { team: team.name })}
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
          {interactive ? tr("Фото формы") : tr("Вращать 360°")}
        </button>
        <button
          hidden={!interactive}
          aria-pressed={!back}
          onClick={() => turn(false)}
        >
          {tr("Спереди")}
        </button>
        <button
          hidden={!interactive}
          aria-pressed={back}
          onClick={() => turn(true)}
        >
          {tr("Сзади")}
        </button>
      </div>
    </div>
  );
}
export function Tactics({
  diagram,
  replay,
  title,
}: {
  diagram: Diagram;
  replay: number;
  title: string;
}) {
  const { tr } = useLanguage();
  const [mode, setMode] = useState<"3d" | "plan">("3d");
  const [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  const [angle, setAngle] = useState({ value: 0, key: 0 });
  const plan = failed || mode === "plan";
  return (
    <div className="play-board">
      <div className="play-board-bar">
        <span>{tr("Тактическая доска")}</span>
        <div className="board-modes" role="group" aria-label={tr("Вид доски")}>
          <button
            aria-pressed={plan}
            onClick={() => {
              setReady(false);
              setMode("plan");
            }}
          >
            {tr("Вид сверху")}
          </button>
          {!failed && (
            <button aria-pressed={!plan} onClick={() => setMode("3d")}>
              3D
            </button>
          )}
        </div>
      </div>
      <div className="play-court" role="img" aria-label={title}>
        {(plan || !ready) && (
          <PlayBoardPlan diagram={diagram} replay={replay} />
        )}
        {!plan && (
          <Canvas
            kind="tactics"
            angle={angle}
            diagram={diagram}
            replay={replay}
            onReady={() => setReady(true)}
            onError={() => {
              setReady(false);
              setFailed(true);
            }}
          />
        )}
      </div>
      <div className="board-caption">
        <div className="play-legend">
          <span>
            <i className="key-pass" />
            {tr("Пас / бросок")}
          </span>
          <span>
            <i className="key-move" />
            {tr("Бег")}
          </span>
          <span>
            <b className="key-dribble" aria-hidden="true">
              ∿
            </b>
            {tr("Ведение")}
          </span>
          {diagram.players.some((p) => p.id < 0) && (
            <span>
              <b aria-hidden="true">×</b>
              {tr("Защита")}
            </span>
          )}
        </div>
        {!plan && ready && (
          <button
            className="rotate-board"
            aria-label={tr("Повернуть доску")}
            title={tr("Повернуть доску")}
            onClick={() =>
              setAngle((a) => ({
                value: a.value + Math.PI / 6,
                key: a.key + 1,
              }))
            }
          >
            <Icon name="rotate" size={17} />
          </button>
        )}
      </div>
    </div>
  );
}
