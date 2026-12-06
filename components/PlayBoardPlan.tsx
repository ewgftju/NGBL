"use client";
import { useEffect, useRef } from "react";
import {
  basket,
  diagramProgress,
  drawRoutes,
  playerLabel,
  pointOn,
  type Diagram,
} from "@/lib/play-diagram";

export default function PlayBoardPlan({
  diagram,
  replay,
}: {
  diagram: Diagram;
  replay: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    function draw(now: number) {
      const p = reduced ? 1 : diagramProgress(now - start);
      const c = ctx!;
      c.setTransform(el.width / 100, 0, 0, el.height / 100, 0, 0);
      c.clearRect(0, 0, 100, 100);
      c.fillStyle = "#e2c399";
      c.fillRect(0, 0, 100, 100);
      c.fillStyle = "#dabc92";
      for (let x = 0; x < 100; x += 5) c.fillRect(x, 0, 2.5, 100);
      c.strokeStyle = "#947856";
      c.lineWidth = 0.32;
      c.strokeRect(5, 5, 90, 90);
      c.strokeRect(38, 5, 24, 28);
      c.beginPath();
      c.ellipse(50, 33, 9, 10, 0, 0, Math.PI);
      c.stroke();
      c.setLineDash([1, 1]);
      c.beginPath();
      c.ellipse(50, 33, 9, 10, 0, Math.PI, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.moveTo(10, 5);
      c.lineTo(10, 13);
      c.ellipse(50, 13, 40, 36, 0, Math.PI, 0, true);
      c.lineTo(90, 5);
      c.stroke();
      c.strokeStyle = "#473a2c";
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(45, 9.5);
      c.lineTo(55, 9.5);
      c.stroke();
      c.strokeStyle = "#ac501a";
      c.beginPath();
      c.ellipse(...basket, 2, 2.4, 0, 0, Math.PI * 2);
      c.stroke();
      drawRoutes(c, diagram.routes);
      for (const token of diagram.players) {
        const [x, y] = pointOn(token, p);
        c.beginPath();
        c.ellipse(x, y, 2.15, 2.75, 0, 0, Math.PI * 2);
        c.fillStyle = token.id > 0 ? "#c4f534" : "#28342d";
        c.fill();
        c.strokeStyle = "#31402b";
        c.lineWidth = 0.35;
        c.stroke();
        c.font = "bold 3.4px Arial";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = token.id > 0 ? "#182317" : "#fff";
        c.fillText(playerLabel(token.id), x, y + 0.16);
      }
      const [x, y] = pointOn(diagram.ball, p);
      c.beginPath();
      c.ellipse(x, y, 1.25, 1.55, 0, 0, Math.PI * 2);
      c.fillStyle = "#ef7f28";
      c.fill();
      c.strokeStyle = "#612d0e";
      c.lineWidth = 0.29;
      c.stroke();
      if (p < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [diagram, replay]);
  return (
    <canvas
      ref={canvas}
      width="850"
      height="665"
      className="play-plan"
      aria-hidden="true"
    />
  );
}
