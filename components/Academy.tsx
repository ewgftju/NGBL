"use client";
import { useEffect, useState } from "react";
import { Crumb } from "./LeagueUI";
import { Tactics } from "./Stages";
import { Seen } from "./Track";
import { Icon } from "./Icons";
const lesson = [
  ["Отдай пас", "Посмотри на партнёра и отдай мяч ему в руки."],
  ["Откройся", "После передачи сместись в сторону и покажи партнёру руки."],
  [
    "Прими мяч",
    "Встреть ответный пас двумя руками и повернись лицом к кольцу.",
  ],
];
export default function Academy() {
  const [step, setStep] = useState(0),
    [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const time = window.setTimeout(() => {
      if (step < 2) setStep(step + 1);
      else setPlaying(false);
    }, 2400);
    return () => clearTimeout(time);
  }, [playing, step]);
  const choose = (n: number) => {
    setStep(n);
    setPlaying(false);
  };
  return (
    <div className="wrap inner">
      <Seen metric="academy" />
      <Crumb items={[["Главная", "/"], ["Академия"]]} />
      <div className="lesson-grid">
        <div>
          <p className="eyeline">
            <i />
            Задание недели
          </p>
          <h1>Пас и открывание</h1>
          <div className="lesson-note" aria-live="polite">
            <small>Шаг {step + 1} из 3</small>
            <h2>{lesson[step][0]}</h2>
            <p>{lesson[step][1]}</p>
          </div>
          <div className="actions">
            <button
              className="btn secondary"
              disabled={step === 0}
              onClick={() => choose(step - 1)}
            >
              <Icon name="back" size={16} />
              Назад
            </button>
            <button
              className="btn primary"
              onClick={() => choose(step === 2 ? 0 : step + 1)}
            >
              {step === 2 ? "Сначала" : "Дальше"}
              <Icon name={step === 2 ? "rotate" : "arrow"} size={16} />
            </button>
          </div>
        </div>
        <Tactics step={step} />
      </div>
      <div className="lesson-bottom">
        <div className="stepper" aria-label="Этап упражнения">
          {lesson.map(([t], i) => (
            <button aria-pressed={step === i} key={t} onClick={() => choose(i)}>
              <b>{i + 1}</b>
              {t}
            </button>
          ))}
        </div>
        <button
          className="text-link"
          onClick={() => {
            if (!playing && step === 2) setStep(0);
            setPlaying(!playing);
          }}
        >
          <Icon name={playing ? "pause" : "play"} size={15} />
          {playing ? "Пауза" : "Все шаги"}
        </button>
      </div>
    </div>
  );
}
