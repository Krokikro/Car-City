"use client";

import { useState } from "react";
import { ruHome, type HomeText } from "@/lib/home-text";
import { fleet as baseFleet, type FleetCar } from "@/lib/fleet";
import { incomeAssumptions as a, type CarClass } from "@/lib/content";
import { carImages } from "@/lib/car-images";
import { hasRent, hasBuy, buyRows } from "@/lib/prices";
import { CarArt } from "../CarArt";
import { Odometer } from "../Odometer";
import { LeadForm } from "../LeadForm";
import { patched } from "@/lib/texts";
import { CALC_X } from "@/lib/text-defaults";
import { usePathname } from "next/navigation";
import { splitLang } from "@/lib/i18n";

// Подписи калькулятора правятся в админке (Тексты → Главная → Калькулятор: подписи). {n} {price} — подстановки.


const CLASSES: CarClass[] = ["ekonom", "komfort", "komfort-plus"];
const cheapest = (fleet: FleetCar[], c: CarClass) => {
  const list = fleet.filter((m) => m.cls === c && m.price > 0 && hasRent(m));
  return list.reduce((best, m) => (m.price < best.price ? m : best), list[0]);
};
// выкуп: самая доступная машина класса по платежу за выкуп (правка SEO 29.12.2026 — калькулятор выгоды на странице «Выкуп»)
const cheapestBuy = (fleet: FleetCar[], c: CarClass) => {
  const list = fleet.filter((m) => m.cls === c && (m.buyPrice ?? 0) > 0 && hasBuy(m) && buyRows(m).length);
  return list.reduce((best, m) => ((m.buyPrice ?? 0) < (best.buyPrice ?? 0) ? m : best), list[0]);
};
const rub = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/ /g, " ");

export function Calculator({ t = ruHome.calculator, classes = ruHome.fleet.classes, cars, initial, carSlug, buy = false }: { t?: HomeText["calculator"]; classes?: Record<string, string>; cars?: FleetCar[]; initial?: CarClass; carSlug?: string; buy?: boolean }) {
  // на странице модели калькулятор сразу открыт на её классе; класса нет среди трёх основных (Бизнес, Грузовой…) —
  // добавляем его четвёртой карточкой, а в классе этой машины считаем по её собственной цене (правка 20.11.2026)
  const list: CarClass[] = initial && !CLASSES.includes(initial) ? [...CLASSES, initial] : CLASSES;
  const [cls, setCls] = useState<CarClass>(initial ?? "komfort");
  const [days, setDays] = useState(6);
  const [hours, setHours] = useState(10);
  const [term, setTerm] = useState<string | null>(null);
  const fleet = cars ?? baseFleet;
  const lang = splitLang(usePathname() || "/").lang;
  const x = patched("calc-x", lang, CALC_X[lang] ?? CALC_X.ru);
  // Месяц = 30 дней: рабочие дни по выбранному графику, аренда за все 30 дней (мин. срок аренды 30 дней).
  const workDays = (days / 7) * 30;
  const gross = hours * a.revenuePerHour[cls] * workDays;
  const commission = gross * (buy ? a.buyCommission : a.parkCommission);
  const fuel = hours * a.fuelPerHour * workDays;
  const own = carSlug ? fleet.find((m) => m.slug === carSlug && m.price > 0 && hasRent(m)) : undefined;
  const pick = (c: CarClass) => (buy ? cheapestBuy(fleet, c) : own && own.cls === c ? own : cheapest(fleet, c));
  // выкуп: строки «срок → платёж в сутки» самой доступной машины класса; по умолчанию — самый долгий срок
  const rows = buy && pick(cls) ? buyRows(pick(cls)) : [];
  const row = rows.find((r) => r.k === term) ?? rows[rows.length - 1];
  const rent = buy ? (row?.p ?? 0) * 30 : pick(cls).price * 30;
  const month = gross - commission - fuel - rent;
  const name = classes[cls].toLowerCase();
  const parts = [
    { k: "net", label: x.net, v: Math.max(0, month) },
    { k: "rent", label: buy ? x.buyPay : x.rent, v: rent },
    { k: "fuel", label: x.fuel, v: fuel },
    { k: "fee", label: x.fee.replace("{n}", String(Math.round((buy ? a.buyCommission : a.parkCommission) * 100))), v: commission },
  ];
  const total = parts.reduce((s, p) => s + p.v, 0) || 1;

  return (
    <section className={`section calc-sec${buy ? " calc-buy" : ""}`} id={buy ? "kalkulyator-vykupa" : "kalkulyator"} aria-labelledby="calc-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="calc-title" className="display" data-split>{buy ? x.buyTitle : t.title}</h2>
          <p className="lead">{buy ? x.buyText : t.text}</p>
        </div>
        <div className="calc-grid">
          <form className="calc" onSubmit={(e) => e.preventDefault()}>
            <fieldset>
              <legend><span className="q-n">1.</span> {t.q1}</legend>
              <div className="calc-cls" role="radiogroup" aria-label={t.q1} style={list.length > 3 ? { gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` } : undefined}>
                {list.map((c) => {
                  const car = pick(c);
                  if (!car) return null;
                  return (
                    <button key={c} type="button" role="radio" aria-checked={c === cls} className="calc-cls-btn" onClick={() => setCls(c)}>
                      <span className="calc-cls-img" aria-hidden="true">
                        {carImages[car.slug] ? <CarArt slug={car.slug} name={car.name} sizes="(max-width: 700px) 30vw, 200px" /> : null}
                      </span>
                      <span className="b">{classes[c]}</span>
                      <small>{x.fromPerDay.replace("{price}", rub(buy ? car.buyPrice ?? 0 : car.price))}</small>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {buy && rows.length > 0 && (
              <fieldset>
                <legend><span className="q-n">2.</span> {x.buyQ}</legend>
                <div className="calc-terms" role="radiogroup" aria-label={x.buyQ}>
                  {rows.map((r) => (
                    <button key={r.k} type="button" role="radio" aria-checked={r.k === row?.k} className="pill" aria-pressed={r.k === row?.k} onClick={() => setTerm(r.k)}>
                      {r.k}<span className="pill-count">{rub(r.p)} ₽</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="calc-sliders">
              <fieldset>
                <legend><span className="q-n">{buy ? 3 : 2}.</span> {t.q2}</legend>
                <div className="calc-val"><span className="b">{days}</span><span>{days === 1 ? x.day1 : days < 5 ? x.day2 : x.day5} {x.perWeek}</span></div>
                <input className="calc-range" type="range" min={1} max={7} step={1} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label={t.q2} style={{ ["--p" as string]: `${((days - 1) / 6) * 100}%` }} />
                <div className="calc-ticks" aria-hidden="true">{[1, 2, 3, 4, 5, 6, 7].map((d) => <span key={d}>{d}</span>)}</div>
              </fieldset>
              <fieldset>
                <legend><span className="q-n">{buy ? 4 : 3}.</span> {t.q3}</legend>
                <div className="calc-val"><span className="b">{hours}</span><span>{hours < 5 ? x.hour2 : x.hour5} {x.perDay}</span></div>
                <input className="calc-range" type="range" min={6} max={12} step={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} aria-label={t.q3} style={{ ["--p" as string]: `${((hours - 6) / 6) * 100}%` }} />
                <div className="calc-ticks" aria-hidden="true">{[6, 7, 8, 9, 10, 11, 12].map((h) => <span key={h}>{h}</span>)}</div>
              </fieldset>
            </div>
            <div className="calc-split" aria-live="polite">
              <p className="mono calc-split-t">{x.split} · {rub(gross)} ₽</p>
              <div className="calc-bar" aria-hidden="true">
                {parts.map((p) => <i key={p.k} className={`b-${p.k}`} style={{ flexGrow: Math.max(p.v, 0) / total }} />)}
              </div>
              <ul className="calc-legend">
                {parts.map((p) => <li key={p.k}><i className={`b-${p.k}`} aria-hidden="true" /><span>{p.label}</span><span className="b">{rub(p.v)} ₽</span></li>)}
              </ul>
            </div>
          </form>
          <div className="calc-out">
            <div className="calc-result" aria-live="polite">
              <p className="mono">{buy ? x.buyResult : t.resultPrefix} {name}</p>
              <Odometer value={Math.max(0, month)} />
              <p className="muted">{t.resultSuffix}</p>
              {buy && row ? (
                <ul className="calc-own">
                  <li><span className="b">{x.owned.replace("{term}", row.k)}</span></li>
                  <li>{row.dep ? x.dep.replace("{sum}", rub(row.dep)) : x.noDep}</li>
                </ul>
              ) : <p className="small muted">{t.note}</p>}
              <p className="demo-note">{buy ? x.buyDisclaimer : x.disclaimer}</p>
            </div>
            <div className="calc-form">
              <p className="h3">{t.formTitle}</p>
              <p className="muted small">{t.formText}</p>
              <LeadForm button={t.formButton} source={buy ? "calculator-buy" : "calculator"} compact askMessenger={false} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
