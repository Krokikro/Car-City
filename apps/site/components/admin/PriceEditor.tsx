"use client";
// Таблица цен аренды или выкупа: модели × графики (сроки). У строки — цена в сутки, старая цена или скидка в %
// (одно пересчитывается из другого), у выкупа — первоначальный взнос. У модели — формат показа скидки
// и комплектации (правка 21.12.2026): название, описание и цены по тем же строкам; первая комплектация — базовая.
import { useMemo, useState } from "react";

export interface Row { k: string; p: number; o?: number; dep?: number }
export interface Trim { name: string; desc?: string; p?: Record<string, number>; dep?: number; eq?: string[] }
export interface Model { slug: string; name: string; cls: string; clsName: string; rows: Row[]; disp: string; custom: boolean; file: Row[]; trims: Trim[]; fileTrims: Trim[]; customTrims: boolean; eqOpts: string[] }

const DISP: [string, string][] = [["auto", "Старая цена + плашка «−N%»"], ["old", "Только зачёркнутая старая цена"], ["badge", "Только плашка «−N%»"], ["upto", "Плашка «до −N%»"], ["none", "Не показывать скидку"]];
const r10 = (n: number) => Math.round(n / 10) * 10;
const pct = (p: number, o?: number) => (o && o > p && p > 0 ? Math.round((1 - p / o) * 100) : 0);
const num = (v: string) => { const n = Math.round(Number(v.replace(/\s/g, "").replace(",", "."))); return Number.isFinite(n) && n > 0 ? n : 0; };

export function PriceEditor({ kind, models, suggest, formId, canWrite }: { kind: "rent" | "buy"; models: Model[]; suggest: string[]; formId: string; canWrite: boolean }) {
  const [data, setData] = useState(models);
  const [cls, setCls] = useState("");
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [trimDirty, setTrimDirty] = useState<Set<string>>(new Set());
  const classes = useMemo(() => [...new Map(models.map((m) => [m.cls, m.clsName])).entries()], [models]);
  const buy = kind === "buy";

  const upd = (slug: string, fn: (m: Model) => Model) => {
    setData((d) => d.map((m) => (m.slug === slug ? fn(m) : m)));
    setDirty((s) => new Set(s).add(slug));
  };
  const setRow = (slug: string, i: number, patch: Partial<Row>) => upd(slug, (m) => ({ ...m, rows: m.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const updTrims = (slug: string, fn: (t: Trim[], m: Model) => Trim[]) => {
    upd(slug, (m) => ({ ...m, trims: fn(m.trims, m) }));
    setTrimDirty((s) => new Set(s).add(slug));
  };
  const setTrim = (slug: string, i: number, patch: Partial<Trim>) => updTrims(slug, (t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setTrimPrice = (slug: string, i: number, k: string, v: number) => updTrims(slug, (t) => t.map((x, j) => (j === i ? { ...x, p: { ...(x.p ?? {}), [k]: v } } : x)));
  const swap = (slug: string, a: number, b: number) => updTrims(slug, (t) => { const n = [...t]; [n[a], n[b]] = [n[b], n[a]]; return n; });

  const payload = JSON.stringify(data.filter((m) => dirty.has(m.slug)).map((m) => ({ slug: m.slug, disp: m.disp, rows: m.rows.filter((r) => r.k.trim() || r.p),
    ...(trimDirty.has(m.slug) ? { trims: m.trims } : {}) })));
  const shown = data.filter((m) => !cls || m.cls === cls);

  return (
    <div className="pnl-prices">
      <input type="hidden" name="kind" value={kind} form={formId} />
      <input type="hidden" name="json" value={payload} form={formId} />
      <div className="pnl-prices-bar">
        <label>Класс<select value={cls} onChange={(e) => setCls(e.target.value)}><option value="">Все классы</option>{classes.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <span className="pnl-muted">{dirty.size ? <b className="pnl-dirty">Изменено моделей: {dirty.size} — нажмите «Сохранить цены»</b> : "Цена в сутки, ₽. Скидку можно ввести процентом или старой ценой — второе посчитается само."}</span>
      </div>
      <datalist id={`sched-${kind}`}>{suggest.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="pnl-table-wrap">
        <table className="pnl-table pnl-price-table">
          <thead>
            <tr><th>Модель</th><th>{buy ? "Срок выкупа / график" : "График работы / срок"}</th><th>Цена в сутки</th><th>Скидка, %</th><th>Старая цена</th>{buy && <th>Первонач. взнос</th>}<th /></tr>
          </thead>
          {shown.map((m) => (
            <tbody key={m.slug} className={dirty.has(m.slug) ? "is-dirty" : ""}>
              {(m.rows.length ? m.rows : [null]).map((r, i) => (
                <tr key={i}>
                  {i === 0 && (
                    <td rowSpan={Math.max(1, m.rows.length) + 1} className="pnl-price-model">
                      <b>{m.name}</b><span className="pnl-muted">{m.clsName}{m.custom ? " · из админки" : " · как в файле"}</span>
                      <label>Показ скидки<select value={m.disp} disabled={!canWrite} onChange={(e) => upd(m.slug, (x) => ({ ...x, disp: e.target.value }))}>{DISP.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
                    </td>
                  )}
                  {r ? (
                    <>
                      <td><input data-nocc list={`sched-${kind}`} value={r.k} maxLength={20} disabled={!canWrite} onChange={(e) => setRow(m.slug, i, { k: e.target.value })} placeholder={buy ? "2 года" : "6/1"} aria-label="График" /></td>
                      <td><input inputMode="numeric" value={r.p || ""} disabled={!canWrite} onChange={(e) => setRow(m.slug, i, { p: num(e.target.value) })} aria-label="Цена в сутки" /></td>
                      <td><input inputMode="numeric" value={pct(r.p, r.o) || ""} disabled={!canWrite} placeholder="0" onChange={(e) => { const d = Math.min(90, num(e.target.value)); setRow(m.slug, i, { o: d && r.p ? r10(r.p / (1 - d / 100)) : undefined }); }} aria-label="Скидка, %" /></td>
                      <td><input inputMode="numeric" value={r.o || ""} disabled={!canWrite} placeholder="—" onChange={(e) => setRow(m.slug, i, { o: num(e.target.value) || undefined })} aria-label="Старая цена" className={r.o && r.o <= r.p ? "pnl-bad" : ""} /></td>
                      {buy && <td><input inputMode="numeric" value={r.dep ?? ""} disabled={!canWrite} placeholder="0" onChange={(e) => setRow(m.slug, i, { dep: num(e.target.value) })} aria-label="Первоначальный взнос" /></td>}
                      <td>{canWrite && <button type="button" className="pnl-icon-btn" title="Удалить строку" aria-label="Удалить строку" onClick={() => upd(m.slug, (x) => ({ ...x, rows: x.rows.filter((_, j) => j !== i) }))}>×</button>}</td>
                    </>
                  ) : (
                    <td colSpan={buy ? 6 : 5} className="pnl-muted">{buy ? "Выкупа нет — машина не показывается на страницах выкупа" : "Аренды нет — у машины не будет цены и кнопки «Арендовать»"}</td>
                  )}
                </tr>
              ))}
              {canWrite && (
                <tr className="pnl-price-add"><td colSpan={buy ? 6 : 5}>
                  <button type="button" className="pnl-link-btn" onClick={() => upd(m.slug, (x) => ({ ...x, rows: [...x.rows, { k: "", p: x.rows[x.rows.length - 1]?.p ?? 0, dep: buy ? x.rows[0]?.dep ?? 0 : undefined }] }))}>+ строка</button>
                  {m.custom && <button type="button" className="pnl-link-btn" onClick={() => upd(m.slug, (x) => ({ ...x, rows: x.file.map((r) => ({ ...r })), disp: "auto" }))}>вернуть цены из файла</button>}
                </td></tr>
              )}
              {m.rows.length > 0 && <tr className="pnl-trims-row"><td colSpan={buy ? 7 : 6}>
                <details className="pnl-trims" open={m.trims.length > 0}>
                  <summary className="pnl-trims-head">
                    <b>Комплектации</b>
                    <span className="pnl-muted">{m.trims.length > 1 ? `${m.trims.length} шт. — на странице модели переключатель комплектаций${trimDirty.has(m.slug) ? "" : m.customTrims ? " · из админки" : " · как в файле"}` : "нет — на странице одна цена"}</span>
                  </summary>
                  {m.trims.map((t, i) => (
                    <div key={i} className="pnl-trim">
                      <div className="pnl-trim-top">
                        <span className="pnl-trim-n mono">{i + 1}</span>
                        <input value={t.name} maxLength={60} disabled={!canWrite} placeholder={i === 0 ? "Базовая, например Active 2WD" : "Название, например Prime 2WD"} aria-label="Название комплектации" onChange={(e) => setTrim(m.slug, i, { name: e.target.value })} />
                        {canWrite && i > 1 && <button type="button" className="pnl-icon-btn" title="Выше" aria-label="Выше" onClick={() => swap(m.slug, i, i - 1)}>↑</button>}
                        {canWrite && i > 0 && i < m.trims.length - 1 && <button type="button" className="pnl-icon-btn" title="Ниже" aria-label="Ниже" onClick={() => swap(m.slug, i, i + 1)}>↓</button>}
                        {canWrite && i > 0 && <button type="button" className="pnl-icon-btn" title="Удалить комплектацию" aria-label="Удалить комплектацию" onClick={() => updTrims(m.slug, (x) => x.filter((_, j) => j !== i))}>×</button>}
                      </div>
                      {i === 0 ? (
                        <p className="pnl-muted pnl-trim-note">Базовая комплектация: цены — строки таблицы модели выше.</p>
                      ) : (
                        <div className="pnl-trim-prices">
                          {m.rows.filter((r) => r.k.trim()).map((r) => (
                            <label key={r.k}><span>{r.k}</span><input inputMode="numeric" value={t.p?.[r.k] || ""} disabled={!canWrite} placeholder="нет" onChange={(e) => setTrimPrice(m.slug, i, r.k, num(e.target.value))} aria-label={`Цена в сутки, ${r.k}`} /></label>
                          ))}
                          {buy && <label><span>Взнос</span><input inputMode="numeric" value={t.dep ?? ""} disabled={!canWrite} placeholder={String(m.rows[0]?.dep ?? 0)} onChange={(e) => { const v = e.target.value.trim(); setTrim(m.slug, i, { dep: v === "" ? undefined : num(v) }); }} aria-label="Первоначальный взнос" /></label>}
                        </div>
                      )}
                      {m.eqOpts.length > 0 && (
                        <div className="pnl-trim-eq" role="group" aria-label="Оснащение комплектации">
                          <span className="pnl-muted">Оснащение — отметьте, что есть в этой комплектации (на сайте — вкладка «Комплектация»):</span>
                          {m.eqOpts.map((o) => (
                            <label key={o}><input type="checkbox" disabled={!canWrite} checked={(t.eq ?? []).includes(o)} onChange={(e) => setTrim(m.slug, i, { eq: e.target.checked ? [...(t.eq ?? []), o] : (t.eq ?? []).filter((x) => x !== o) })} />{o}</label>
                          ))}
                        </div>
                      )}
                      <textarea value={t.desc ?? ""} maxLength={600} rows={2} disabled={!canWrite} placeholder="Короткое описание комплектации для вкладки «Комплектация» (необязательно)" aria-label="Описание комплектации" onChange={(e) => setTrim(m.slug, i, { desc: e.target.value })} />
                    </div>
                  ))}
                  {canWrite && (
                    <div className="pnl-trims-btns">
                      <button type="button" className="pnl-link-btn" onClick={() => updTrims(m.slug, (x, mm) => {
                        const base = mm.rows.filter((r) => r.k.trim() && r.p);
                        const eq = mm.eqOpts.length ? [...(x[x.length - 1]?.eq ?? mm.eqOpts)] : undefined;
                        const add: Trim = { name: "", p: Object.fromEntries(base.map((r) => [r.k, r.p])), ...(eq ? { eq } : {}) };
                        return x.length ? [...x, add] : [{ name: "", desc: "", ...(eq ? { eq: [...eq] } : {}) }, add];
                      })}>{m.trims.length ? "+ комплектация" : "+ добавить комплектации"}</button>
                      {m.trims.length > 0 && <button type="button" className="pnl-link-btn" onClick={() => updTrims(m.slug, () => [])}>убрать все комплектации</button>}
                      {(m.customTrims || trimDirty.has(m.slug)) && m.fileTrims.length > 0 && <button type="button" className="pnl-link-btn" onClick={() => updTrims(m.slug, (_, mm) => mm.fileTrims.map((t) => ({ ...t, p: t.p ? { ...t.p } : undefined })))}>вернуть комплектации из файла</button>}
                    </div>
                  )}
                </details>
              </td></tr>}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
