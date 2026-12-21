// Комплектации моделей (правка 08.12.2026): в карточке машины можно переключить комплектацию — меняются цена «от» и таблица.
// С 21.12.2026 комплектации и их цены правятся в админке («Автопарк и цены» → вкладки цен, блок «Комплектации» у модели)
// и хранятся в settings.prices (rentTrims / buyTrims). Если у модели в админке комплектаций ещё не задавали — берутся
// из списка ниже (начальные данные из прайса «ВИТРИНА ВЫКУП» / «АРЕНДА ТАКСИ»).
// Первая комплектация — базовая: её цены — таблица модели. У остальных — свои цены по тем же строкам (срокам или графикам).
import type { FleetCar } from "./fleet";
import { rentRows, buyRows, priceTables, type PriceRow, type TrimSet } from "./prices";
import { priceTable, type PriceTable } from "./model-panels";

/** rows — цена в сутки по строкам таблицы сайта (1 год, 1,5 года, 2 года, 3 года / 7/0, 6/1, 5/2); 0 — такого срока нет */
interface FileTrim { name: string; rows?: number[] }

// prettier-ignore
const TRIMS: Record<string, { rent?: FileTrim[]; buy?: FileTrim[] }> = {
  "tenet-t7": { buy: [{ name: "Active 2WD" }, { name: "Prime 2WD", rows: [9256, 6930, 5745, 4681] }, { name: "Active 4WD", rows: [9296, 6960, 5770, 4701] }] },
  "jetour-dashing": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [8263, 6187, 5129, 4179] }] },
  "jetour-x70-plus": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [9256, 6930, 5745, 4681] }] },
  "geely-coolray": { buy: [{ name: "Comfort, 2023 год" }, { name: "Flagship, 2022 год", rows: [4966, 3718, 3082, 2511] }] },
  "geely-preface": { buy: [{ name: "Flagship, пробег от 40 тыс. км" }, { name: "Flagship, пробег от 20 тыс. км", rows: [7866, 5889, 4882, 3978] }] },
  "exeed-lx-2023": { buy: [{ name: "Luxury" }, { name: "Luxury, не из-под такси (~60 тыс. км)", rows: [5959, 4462, 3699] }] },
  "belgee-x50": { rent: [{ name: "2024 год" }, { name: "2025 год", rows: [2800, 3270, 3920] }] },
  "geely-atlas-pro": { rent: [{ name: "2023 год" }, { name: "2024 год", rows: [3300, 3850, 4620] }] },
};

/** Комплектации из файла в формате админки: цены по ключам строк базовой таблицы */
export function fileTrims(slug: string, kind: "rent" | "buy", base: PriceRow[]): TrimSet[] {
  const list = TRIMS[slug]?.[kind] ?? [];
  return list.map((t) => (t.rows ? { name: t.name, p: Object.fromEntries(base.map((r, j) => [r.k, t.rows![j] ?? 0]).filter(([, v]) => Number(v) > 0)) } : { name: t.name }));
}

/** Комплектации машины: из админки, если там заданы, иначе из файла */
function trimSets(car: FleetCar, kind: "rent" | "buy", base: PriceRow[]): TrimSet[] {
  const own = priceTables()[car.slug]?.[kind === "buy" ? "buyTrims" : "rentTrims"];
  return own ?? fileTrims(car.slug, kind, base);
}

/** Строки цен комплектации: базовая — таблица модели; остальные — цены комплектации по тем же строкам */
function rowsOf(t: TrimSet, i: number, base: PriceRow[]): PriceRow[] {
  if (i === 0 || !t.p) return base;
  return base
    .map((r) => ({ ...r, p: Number(t.p![r.k] ?? 0), o: undefined, ...(t.dep !== undefined && r.dep !== undefined ? { dep: t.dep } : {}) }))
    .filter((r) => r.p > 0);
}

export interface TrimView { name: string; price: number; table?: PriceTable }

/** Комплектации машины для карточки аренды или выкупа; меньше двух — переключателя нет */
export function trimsOf(car: FleetCar | undefined, mode: "arenda" | "vykup" | undefined, lang = "ru"): TrimView[] | undefined {
  if (!car) return undefined;
  const kind = mode === "vykup" ? "buy" : "rent";
  const base = kind === "buy" ? buyRows(car) : rentRows(car);
  if (!base.length) return undefined;
  const list = trimSets(car, kind, base);
  if (list.length < 2) return undefined;
  const out: TrimView[] = [];
  list.forEach((t, i) => {
    const rows = rowsOf(t, i, base);
    if (!rows.length) return;
    out.push({ name: t.name, price: Math.min(...rows.map((r) => r.p)), table: priceTable(car, mode, lang, rows) });
  });
  return out.length > 1 ? out : undefined;
}

/** Комплектации со строками цен — для табов «Комплектация» и «Условия» (одна комплектация — одна запись без названия) */
export function trimRows(car: FleetCar | undefined, mode: "arenda" | "vykup" | undefined): { name: string; rows: PriceRow[]; eq?: string[] }[] {
  if (!car) return [];
  const kind = mode === "vykup" ? "buy" : "rent";
  const base = kind === "buy" ? buyRows(car) : rentRows(car);
  if (!base.length) return [];
  const list = trimSets(car, kind, base);
  if (list.length < 2) return [{ name: "", rows: base }];
  return list.map((t, i) => ({ name: t.name, rows: rowsOf(t, i, base), ...(t.eq ? { eq: t.eq } : {}) })).filter((t) => t.rows.length);
}

/** Описания комплектаций из админки (по порядку комплектаций); undefined — описаний в админке нет, берутся из карточки модели */
export function trimDescs(car: FleetCar | undefined, mode: "arenda" | "vykup" | undefined): string[] | undefined {
  if (!car) return undefined;
  const own = priceTables()[car.slug]?.[mode === "vykup" ? "buyTrims" : "rentTrims"];
  if (!own || !own.some((t) => t.desc?.trim())) return undefined;
  return own.map((t) => t.desc?.trim() ?? "");
}
