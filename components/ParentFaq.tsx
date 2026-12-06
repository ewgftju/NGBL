"use client";

import { useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n/routing";
import type { Answer } from "@/lib/parent-faq";

const copy = {
  ru: {
    badge: "Закрытое превью",
    title: "Помощник для родителей",
    intro: "Спросите о первом туре, игровых залах или правилах подсчёта.",
    privacy: "Не вводите имена детей, контакты и другие личные данные.",
    demo: "Демо без API. Нажмите на один из примеров, чтобы посмотреть ответ.",
    placeholder: "Например: где играют 3–4 классы?",
    label: "Ваш вопрос",
    examples: "Примеры вопросов",
    action: "Спросить",
    loading: "Проверяю материалы лиги…",
    error: "Не удалось получить ответ. Попробуйте чуть позже.",
    rate: "API временно ограничил запросы. Попробуйте позже.",
    answer: "Ответ",
  },
  kk: {
    badge: "Жабық сынақ нұсқасы",
    title: "Ата-аналарға арналған көмекші",
    intro: "Бірінші тур, ойын залдары немесе есеп жүргізу ережелері туралы сұраңыз.",
    privacy: "Балалардың аты-жөнін, байланыс деректерін және басқа жеке мәліметтерді енгізбеңіз.",
    demo: "API қосылмаған демо. Жауапты көру үшін сұрақ үлгісін таңдаңыз.",
    placeholder: "Мысалы: 3–4 сыныптар қай залда ойнайды?",
    label: "Сұрағыңыз",
    examples: "Сұрақ үлгілері",
    action: "Сұрау",
    loading: "Лига материалдарын тексеріп жатырмын…",
    error: "Жауап алу мүмкін болмады. Кейінірек қайталап көріңіз.",
    rate: "API сұрауларды уақытша шектеді. Кейінірек қайталап көріңіз.",
    answer: "Жауап",
  },
} as const;

export default function ParentFaq({ lang, live, samples }: {
  lang: Locale;
  live: boolean;
  samples: Array<{ question: string; sample: Answer }>;
}) {
  const t = copy[lang];
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function ask(value: string) {
    if (!live || busy || !value.trim()) return;
    setBusy(true); setAnswer(undefined); setError("");
    try {
      const res = await fetch("/api/parent-faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, lang }),
      });
      if (!res.ok) { setError(res.status === 429 ? t.rate : t.error); return; }
      setAnswer(await res.json());
    } catch { setError(t.error); }
    finally { setBusy(false); }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void ask(question);
  }
  return (
    <section className="wrap section faq-pilot">
      <span className="faq-badge">{t.badge}</span>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
      <div className="faq-panel">
        {live ? <form onSubmit={submit}>
          <label htmlFor="faq-question">{t.label}</label>
          <div className="faq-form">
            <input id="faq-question" value={question} onChange={(e) => setQuestion(e.target.value)}
              placeholder={t.placeholder} maxLength={240} autoComplete="off" required />
            <button type="submit" disabled={busy || !question.trim()}>{t.action}</button>
          </div>
          <p className="faq-note">{t.privacy}</p>
        </form> : <p className="faq-note">{t.demo}</p>}
        <div className="faq-examples" role="group" aria-label={t.examples}>
          {samples.map(({ question: suggestion, sample }) => (
            <button key={suggestion} type="button" disabled={busy} onClick={() => {
              setQuestion(suggestion);
              if (live) void ask(suggestion); else setAnswer(sample);
            }}>{suggestion}</button>
          ))}
        </div>
        <div aria-live="polite" aria-busy={busy}>
          {busy && <p className="faq-status">{t.loading}</p>}
          {error && <p className="faq-status">{error}</p>}
          {answer && <div className="faq-answer">
            <h2>{t.answer}</h2><p>{answer.text}</p>
            {answer.source && <a href={answer.source.href}>{answer.source.label} ↗</a>}
          </div>}
        </div>
      </div>
    </section>
  );
}
