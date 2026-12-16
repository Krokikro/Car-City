// Комплектации моделей (правка 08.12.2026): в карточке машины можно переключить комплектацию — меняются цена «от» и таблица.
// Источник — прайс «ВИТРИНА ВЫКУП» / «АРЕНДА ТАКСИ» (Google-таблица). Первая комплектация — базовая: её цены те же,
// что на сайте сейчас (таблицы из админки, «Автопарк и цены»). У остальных — цены из прайса по тем же строкам (срокам или графикам).
import type { FleetCar } from "./fleet";
import { rentRows, buyRows, type PriceRow } from "./prices";
import { priceTable, type PriceTable } from "./model-panels";

/** rows — цена в сутки по строкам таблицы сайта (1 год, 1,5 года, 2 года, 3 года / 7/0, 6/1, 5/2); 0 — такого срока нет */
interface Trim { name: string; rows?: number[] }

// prettier-ignore
const TRIMS: Record<string, { rent?: Trim[]; buy?: Trim[] }> = {
  "tenet-t7": { buy: [{ name: "Active 2WD" }, { name: "Prime 2WD", rows: [9256, 6930, 5745, 4681] }, { name: "Active 4WD", rows: [9296, 6960, 5770, 4701] }] },
  "jetour-dashing": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [8263, 6187, 5129, 4179] }] },
  "jetour-x70-plus": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [9256, 6930, 5745, 4681] }] },
  "geely-coolray": { buy: [{ name: "Comfort, 2023 год" }, { name: "Flagship, 2022 год", rows: [4966, 3718, 3082, 2511] }] },
  "geely-preface": { buy: [{ name: "Flagship, пробег от 40 тыс. км" }, { name: "Flagship, пробег от 20 тыс. км", rows: [7866, 5889, 4882, 3978] }] },
  "exeed-lx-2023": { buy: [{ name: "Luxury" }, { name: "Luxury, не из-под такси (~60 тыс. км)", rows: [5959, 4462, 3699] }] },
  "belgee-x50": { rent: [{ name: "2024 год" }, { name: "2025 год", rows: [2800, 3270, 3920] }] },
  "geely-atlas-pro": { rent: [{ name: "2023 год" }, { name: "2024 год", rows: [3300, 3850, 4620] }] },
};

export interface TrimView { name: string; price: number; table?: PriceTable }

/** Комплектации машины для карточки аренды или выкупа; меньше двух — переключателя нет */
export function trimsOf(car: FleetCar | undefined, mode: "arenda" | "vykup" | undefined, lang = "ru"): TrimView[] | undefined {
  if (!car) return undefined;
  const list = TRIMS[car.slug]?.[mode === "vykup" ? "buy" : "rent"];
  if (!list || list.length < 2) return undefined;
  const base = mode === "vykup" ? buyRows(car) : rentRows(car);
  if (!base.length) return undefined;
  const out: TrimView[] = [];
  for (const t of list) {
    const rows: PriceRow[] = t.rows ? base.map((r, j) => ({ ...r, p: t.rows![j] ?? 0, o: undefined })).filter((r) => r.p > 0) : base;
    if (!rows.length) continue;
    out.push({ name: t.name, price: Math.min(...rows.map((r) => r.p)), table: priceTable(car, mode, lang, rows) });
  }
  return out.length > 1 ? out : undefined;
}

/** Комплектации со строками цен — для табов «Комплектация» и «Условия» (одна комплектация — одна запись без названия) */
export function trimRows(car: FleetCar | undefined, mode: "arenda" | "vykup" | undefined): { name: string; rows: PriceRow[] }[] {
  if (!car) return [];
  const base = mode === "vykup" ? buyRows(car) : rentRows(car);
  if (!base.length) return [];
  const list = TRIMS[car.slug]?.[mode === "vykup" ? "buy" : "rent"] ?? [];
  if (list.length < 2) return [{ name: "", rows: base }];
  return list
    .map((t) => ({ name: t.name, rows: t.rows ? base.map((r, j) => ({ ...r, p: t.rows![j] ?? 0, o: undefined })).filter((r) => r.p > 0) : base }))
    .filter((t) => t.rows.length);
}
