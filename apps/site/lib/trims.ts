// Комплектации моделей (правка 08.12.2026): в карточке машины можно переключить комплектацию — меняются цена «от» и таблица.
// С 21.12.2026 комплектации и их цены правятся в админке («Автопарк и цены» → вкладки цен, блок «Комплектации» у модели)
// и хранятся в settings.prices (rentTrims / buyTrims). Если у модели в админке комплектаций ещё не задавали — берутся
// из списка ниже (начальные данные из прайса «ВИТРИНА ВЫКУП» / «АРЕНДА ТАКСИ»).
// Первая комплектация — базовая: её цены — таблица модели. У остальных — свои цены по тем же строкам (срокам или графикам).
import type { FleetCar } from "./fleet";
import { rentRows, buyRows, priceTables, type PriceRow, type TrimSet } from "./prices";
import { priceTable, type PriceTable } from "./model-panels";

/** rows — цена в сутки по строкам таблицы сайта (1 год, 1,5 года, 2 года, 3 года / 7/0, 6/1, 5/2); 0 — такого срока нет */
interface FileTrim { name: string; rows?: number[]; /** свой первоначальный взнос (выкуп) */ dep?: number }

// prettier-ignore
const TRIMS: Record<string, { rent?: FileTrim[]; buy?: FileTrim[] }> = {
  // сверено с прайсом «ВИТРИНА ВЫКУП» / «АРЕНДА ТАКСИ» 21.12.2026
  "tenet-t7": { buy: [{ name: "Active 2WD" }, { name: "Prime 2WD", rows: [9575, 6930, 5745, 4681] }, { name: "Active 4WD", rows: [9986, 7228, 5992, 4882] }] },
  "jetour-dashing": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [8548, 6187, 5129, 4179] }] },
  "jetour-x70-plus": { buy: [{ name: "Комфорт" }, { name: "Престиж", rows: [9575, 6930, 5745, 4681] }] },
  "geely-preface": { buy: [{ name: "Luxury, 2024 год, пробег ~90 тыс. км" }, { name: "Flagship, 2024 год, пробег до 45 тыс. км", rows: [8548, 6187, 5129, 4179] }] },
  "exeed-lx-2023": { buy: [{ name: "Luxury" }, { name: "Luxury, не из-под такси (~60 тыс. км)", rows: [6164, 4462, 3699] }] },
  "belgee-x50": {
    rent: [{ name: "2024 год" }, { name: "2025 год", rows: [2800, 3270, 3920] }],
    buy: [{ name: "Active, 2024 год" }, { name: "Style, 2024 год", rows: [5548, 4016, 3329, 2712] }, { name: "Prestige, 2024 год", rows: [5753, 4164, 3452, 2813] }, { name: "Active, 2025 год", rows: [0, 4670, 3871, 3154] }],
  },
  "belgee-x70": { buy: [{ name: "Active, 2024 год" }, { name: "Active, 2025 год", rows: [6288, 4551, 3773, 3400], dep: 170000 }, { name: "Style, 2025 год", rows: [6493, 4700, 3896, 3400], dep: 170000 }] },
  "geely-atlas-pro": { rent: [{ name: "2023 год" }, { name: "2024 год", rows: [3300, 3850, 4620] }] },
  "chery-tiggo-7-pro": { buy: [{ name: "2023 год" }, { name: "2023 год, с панорамной крышей", rows: [4932, 3569, 2959, 2411] }] },
  "chery-tiggo-7-pro-max": { buy: [{ name: "Prestige, 1.5 вариатор, 2023 год" }, { name: "Ultimate, 1.6 робот, 2024 год", rows: [7192, 5205, 4315, 3516] }] },
  "voyah-dream": { buy: [{ name: "2023 год" }, { name: "2024 год, пробег 41 тыс. км", rows: [19726, 14277, 11836, 9644] }, { name: "Long Range, 2026 год", rows: [27329, 19780, 16397, 13361], dep: 500000 }] },
  "sollers-atlant-sf4-l4": { buy: [{ name: "2024 год, пробег от 100 тыс. км" }, { name: "2025 год, пробег 70 тыс. км", rows: [11301, 8180, 6781, 5525] }, { name: "2026 год", rows: [12945, 9370, 7767, 6329] }] },
};

/** Комплектации из файла в формате админки: цены по ключам строк базовой таблицы */
export function fileTrims(slug: string, kind: "rent" | "buy", base: PriceRow[]): TrimSet[] {
  const list = TRIMS[slug]?.[kind] ?? [];
  return list.map((t) => (t.rows ? { name: t.name, p: Object.fromEntries(base.map((r, j) => [r.k, t.rows![j] ?? 0]).filter(([, v]) => Number(v) > 0)), ...(t.dep !== undefined ? { dep: t.dep } : {}) } : { name: t.name }));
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
