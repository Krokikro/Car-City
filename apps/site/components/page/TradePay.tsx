"use client";

import { useState } from "react";

// «Как изменится платёж» на странице трейд-ина: оценка машины ползунком → платёж в сутки с зачётом.
// Платёж и число дней берутся из текста блока (правится в админке), например «с платежом 3 500 ₽ в сутки … на 730 дней».
const rub = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0| /g, " ");

export function TradePay({ base, days, note }: { base: number; days: number; note?: string }) {
  const MAX = 1_500_000;
  const [v, setV] = useState(365_000);
  const cut = Math.round(v / days);
  const pay = Math.max(0, base - cut);
  return (
    <div className="tip-card" aria-live="polite">
      <p className="mono tip-k">Пример расчёта</p>
      <label className="tip-l" htmlFor="tip-range">Оценка вашего авто</label>
      <p className="tip-v">{rub(v)}&nbsp;₽</p>
      <input
        id="tip-range"
        className="calc-range"
        type="range"
        min={0}
        max={MAX}
        step={5000}
        value={v}
        onChange={(e) => setV(Number(e.target.value))}
        style={{ ["--p" as string]: `${(v / MAX) * 100}%` }}
      />
      <div className="tip-scale mono" aria-hidden="true"><span>0 ₽</span><span>{rub(MAX)} ₽</span></div>
      <div className="tip-res">
        <p className="tip-l">Платёж с трейд-ином</p>
        <p className="tip-v">{rub(pay)}&nbsp;₽ <span>в сутки</span></p>
        <p className="tip-diff">{cut > 0 ? `На ${rub(Math.min(cut, base))} ₽ меньше в день` : "Сдвиньте ползунок, чтобы увидеть экономию"}</p>
      </div>
      {note && <p className="tip-note">{note}</p>}
    </div>
  );
}
