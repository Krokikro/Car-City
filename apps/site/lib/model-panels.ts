// Две таблички под фото на странице модели: «Цена» (главное) и «Детали» (характеристики).
// Берём таблицы из текста страницы старого сайта и убираем их из разделов ниже, чтобы не повторять.
import { loc } from "./ui-terms";
import type { Parsed } from "./blocks";
import type { FleetCar } from "./fleet";
import { rentRows, buyRows, type PriceRow } from "./prices";

export interface PriceTable { head: string[]; rows: string[][] }
export interface Panels { price?: PriceTable; details: [string, string][] }

const TBL = /<div class="tbl"[^>]*>\s*<table>([\s\S]*?)<\/table>\s*<\/div>/g;
const cells = (row: string, tag: "th" | "td") => [...row.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "g"))].map((m) => m[1].trim());

function parseTable(inner: string) {
  const head = cells(inner.match(/<thead>([\s\S]*?)<\/thead>/)?.[1] ?? "", "th");
  const rows = [...(inner.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? "").matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => cells(m[1], "td"));
  return { head, rows };
}
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
// денежная ячейка → <span class="b pm">; срок («1 год», «от 3-7 дней») оставляем текстом
const money = (h: string) => {
  if (/pr-now/.test(h)) return h;
  const t = text(h);
  if (/год|дн|мес/.test(t) || !/\d/.test(t)) return t;
  return `<span class="b pm">${/₽/.test(t) ? t.replace(/\s*₽/, "&nbsp;₽") : `${t}&nbsp;₽`}</span>`;
};

// «Объем двигателя 2 л» → [«Объем двигателя», «2 л»], «2020 год выпуска» → [«Год выпуска», «2020»]
function specPair(s: string): [string, string] | null {
  let m = s.match(/^(\d{4})\s+год выпуска$/i);
  if (m) return ["Год выпуска", m[1]];
  m = s.match(/^(.*?)\s+привод$/i);
  if (m) return ["Привод", m[1][0].toUpperCase() + m[1].slice(1)];
  m = s.match(/^(Объем двигателя|Средний расход|Расход|Мощность|Коробка|КПП|Грузоподъемность|Объем кузова|Двигатель)\s*:?\s+(.+)$/i);
  if (m) return [m[1], m[2]];
  return null;
}

const fmt = (n: number) => n.toLocaleString("ru-RU").replace(/\s/g, "\u00a0");
const cell = (r: PriceRow) => (r.o && r.o > r.p ? `<span class="pr-now">${fmt(r.p)}&nbsp;₽</span><s class="pr-old">${fmt(r.o)}&nbsp;₽</s>` : `<span class="b pm">${fmt(r.p)}&nbsp;₽</span>`);
const H: Record<string, { sched: string; term: string; dep: string; pay: string; perDay: string }> = {
  ru: { sched: "График", term: "Срок", dep: "Взнос", pay: "Платёж в сутки", perDay: "Цена в сутки" },
  en: { sched: "Schedule", term: "Term", dep: "Down payment", pay: "Daily payment", perDay: "Price per day" },
  ky: { sched: "График", term: "Мөөнөт", dep: "Алгачкы төлөм", pay: "Суткалык төлөм", perDay: "Суткасына баасы" },
  kk: { sched: "Кесте", term: "Мерзім", dep: "Бастапқы жарна", pay: "Тәуліктік төлем", perDay: "Тәулігіне бағасы" },
  uz: { sched: "Jadval", term: "Muddat", dep: "Boshlang‘ich to‘lov", pay: "Kunlik to‘lov", perDay: "Bir kunlik narx" },
};

/** Таблица цен машины из единого источника (lib/prices.ts): аренда по графикам/срокам или выкуп без выкупного платежа */
export function priceTable(car: FleetCar, mode: "arenda" | "vykup" | undefined, lang = "ru", given?: PriceRow[]): PriceTable | undefined {
  const h = H[lang] ?? H.ru;
  if (mode === "vykup") {
    const rows = given ?? buyRows(car);
    if (!rows.length) return undefined;
    const dep = rows.some((r) => r.dep);
    return { head: dep ? [h.dep, h.term, h.pay] : [h.term, h.pay], rows: rows.map((r) => (dep ? [r.dep ? `${fmt(r.dep)}&nbsp;₽` : "—", loc(lang, r.k), cell(r)] : [loc(lang, r.k), cell(r)])) };
  }
  const rows = given ?? rentRows(car);
  if (!rows.length) return undefined;
  const truck = rows.some((r) => r.dep);
  return { head: [truck ? h.term : h.sched, h.perDay], rows: rows.map((r) => [loc(lang, r.k), cell(r)]) };
}

export function modelPanels(p: Parsed, car?: FleetCar, clsName?: string, mode?: "arenda" | "vykup", lang = "ru"): Panels {
  let price: PriceTable | undefined;
  let details: [string, string][] = [];
  for (const b of p.blocks) {
    if (b.t !== "section") continue;
    b.html = b.html.replace(TBL, (whole, inner: string) => {
      const t = parseTable(inner);
      const h0 = (t.head[0] ?? "").toLowerCase();
      if (!details.length && /параметр/.test(h0)) {
        details = t.rows.filter((r) => r[1] && !/пусто/i.test(r[1])).map((r) => [text(r[0]), text(r[1])]);
        return "";
      }
      if (!price && /график|модель|взнос|депозит|срок/.test(t.head.join(" ").toLowerCase())) {
        // «Модель | График 7/0 | 6/1 | 5/2» в одну строку → столбиком: график → цена
        if (/модель/.test(h0) && t.rows.length === 1) price = { head: ["График", "Цена в сутки"], rows: t.head.slice(1).map((h, i) => [h.replace(/^График\s*/i, ""), money(t.rows[0][i + 1] ?? "")]) };
        else price = { head: t.head, rows: t.rows.map((r) => r.map((c, i) => (i === 0 ? c : money(c)))) };
        return "";
      }
      return whole;
    });
  }
  // цены — из единого источника, чтобы совпадали с карточками и страницами классов
  if (car) price = priceTable(car, mode, lang) ?? price;
  // выкупной платёж в таблицах не показываем
  if (price) {
    const drop = price.head.findIndex((x) => /выкупн|buyout|redemption/i.test(x));
    if (drop >= 0) price = { head: price.head.filter((_, i) => i !== drop), rows: price.rows.map((r) => r.filter((_, i) => i !== drop)) };
  }
  // нет таблицы характеристик — собираем из строк под заголовком и данных автопарка
  const have = new Set(details.map(([k]) => k.toLowerCase()));
  const add = (k: string, v?: string) => { if (v && !have.has(k.toLowerCase())) { details.push([k, v]); have.add(k.toLowerCase()); } };
  for (const s of p.intro.specs) { const pr = specPair(s); if (pr) add(pr[0], pr[1]); }
  add("Объем двигателя", car?.engine);
  add("Коробка", car?.gearbox);
  if (clsName) add("Класс", clsName);
  // подписи и значения из данных — на язык страницы
  if (lang !== "ru") details = details.map(([k, v]) => [loc(lang, k), loc(lang, v)]);
  return { price, details };
}
