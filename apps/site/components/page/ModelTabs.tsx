"use client";

import { useState } from "react";
import type { EqItem, Icon, ModelInfo } from "@/lib/model-info";

// Табы в карточке машины (правка 16.12.2026, макет «Frame 49»): «Об авто», «Комплектация», «Условия выкупа/аренды», «Характеристики».
// Все четыре панели в разметке сразу (тексты видят поисковики), кнопки только переключают видимую. Стили — app/styles/v3.css (.mtab-*).

export interface TabTrim { name: string; rows: { k: string; p: number; dep?: number }[]; /** опции оснащения, которые есть у комплектации (галочки из админки); нет — по отметкам в карточке модели */ eq?: string[] }
interface Props {
  name: string;
  mode: "vykup" | "arenda";
  info: ModelInfo;
  line: [Icon, string, string][];
  rating?: [number, number];
  trims: TabTrim[];
  seo?: string;
  buyHref?: string;
}

const rub = (n: number) => `${n.toLocaleString("ru-RU").replace(/ /g, " ")} ₽`;

const ICONS: Record<Icon, string> = {
  money: "M3 7h18v10H3zM7 12h.01M17 12h.01M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  plane: "M10.5 3.5l1.5-1 1.5 1V9l7 4v2l-7-2v4.5l2 1.5v1.5l-3.5-1-3.5 1V19l2-1.5V13l-7 2v-2l7-4z",
  fuel: "M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6 9h6M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V8l-3-3",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  box: "M3 7.5L12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7",
  wrench: "M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8a2.8 2.8 0 0 1-4-4l8-8zM14.5 6.5L17 4a4 4 0 0 1 3 3l-2.5 2.5",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2.2.6 3.5 2.6 3.5 6",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
};
const Ico = ({ k }: { k: Icon }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[k]} /></svg>
);
const Yes = () => (
  <svg className="mtab-yes" viewBox="0 0 24 24" width="20" height="20" aria-label="есть"><circle cx="12" cy="12" r="11" fill="var(--cc-signal)" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Star = ({ on }: { on: number }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <defs><linearGradient id={`st${Math.round(on * 100)}`}><stop offset={`${on * 100}%`} stopColor="var(--cc-signal)" /><stop offset={`${on * 100}%`} stopColor="rgba(128,128,128,.35)" /></linearGradient></defs>
    <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill={`url(#st${Math.round(on * 100)})`} />
  </svg>
);

const optName = (o: EqItem) => (typeof o === "string" ? o : o[0]);
const has = (o: EqItem, i: number) => typeof o === "string" || o[1][i] !== "0";

export function ModelTabs({ name, mode, info, line, rating, trims, seo, buyHref }: Props) {
  const buy = mode === "vykup";
  const tabs = ["Об авто", "Комплектация", buy ? "Условия выкупа" : "Условия аренды", "Характеристики"];
  const [tab, setTab] = useState(0);
  const [sel, setSel] = useState(0);
  const [diff, setDiff] = useState(false);
  const [cmp, setCmp] = useState(false);
  const [picked, setPicked] = useState<number[]>(() => trims.map((_, i) => i).slice(0, 3));
  const [term, setTerm] = useState<number | null>(null);

  const n = trims.length;
  // какие опции есть у комплектации: из админки (eq) или по отметкам «010» в карточке модели
  const hasI = (o: EqItem, i: number) => (trims[i]?.eq ? trims[i].eq!.includes(optName(o)) : has(o, i));
  const vary = (o: EqItem, k: number) => Array.from({ length: k }, (_, i) => hasI(o, i)).some((v, _, a) => v !== a[0]);
  const multi = n > 1 && info.eq.some(([, items]) => items.some((o) => vary(o, n)));
  const groups = info.eq.map(([g, items]) => [g, diff ? items.filter((o) => vary(o, n)) : items] as const).filter(([, items]) => items.length);
  const label = (t: TabTrim) => t.name || name;
  const minP = (t: TabTrim) => Math.min(...t.rows.map((r) => r.p));

  const cur = trims[sel] ?? trims[0];
  const rows = cur?.rows ?? [];
  // по умолчанию — самый выгодный вариант (для выкупа — самый долгий срок, для аренды — график 7/0)
  const ti = term ?? (rows.length ? rows.reduce((b, r, i) => (r.p < rows[b].p ? i : b), 0) : 0);
  const row = rows[ti];
  const dep = rows.find((r) => r.dep !== undefined)?.dep;
  const graphs = rows.some((r) => /\d\/\d/.test(r.k));

  const trimCard = (t: TabTrim, i: number, check: boolean) => (
    <button
      key={i}
      type="button"
      className="mtab-trim"
      aria-pressed={check ? picked.includes(i) : sel === i}
      onClick={() => (check ? setPicked((p) => (p.includes(i) ? (p.length > 2 ? p.filter((x) => x !== i) : p) : [...p, i].sort())) : setSel(i))}
    >
      {check && <span className="mtab-box" aria-hidden="true" />}
      <b>{label(t)}</b>
      {t.rows.length > 0 && <span className="mono">от {rub(minP(t))} / сутки</span>}
    </button>
  );

  return (
    <section className="section mtab" id="model-tabs">
      <div className="wrap">
        <div className="mtab-bar" role="tablist" aria-label={`О модели ${name}`}>
          {tabs.map((t, i) => (
            <button key={t} type="button" role="tab" id={`mtab-t${i}`} aria-controls={`mtab-p${i}`} aria-selected={tab === i} className="mtab-pill" onClick={() => setTab(i)}>
              {t}
            </button>
          ))}
        </div>

        {/* 1. Об авто */}
        <div className="mtab-panel" role="tabpanel" id="mtab-p0" aria-labelledby="mtab-t0" hidden={tab !== 0}>
          <div className="mtab-about">
            <div>
              <h2 className="display">Об авто {name}</h2>
              <p className="mtab-lead">{info.lead}</p>
              {rating && (
                <div className="mtab-rate">
                  <div className="mtab-rate-top"><span className="mono">Яндекс Гараж</span></div>
                  <div className="mtab-rate-main">
                    <span className="mtab-rate-n">{rating[0].toFixed(2).replace(/0$/, "")}<small> / 5</small></span>
                    <span className="mtab-stars" aria-label={`${rating[0]} из 5`}>{[0, 1, 2, 3, 4].map((s) => <Star key={s} on={Math.max(0, Math.min(1, rating[0] - s))} />)}</span>
                  </div>
                  <span className="mtab-rate-l">Рейтинг модели среди водителей</span>
                </div>
              )}
            </div>
            <div className="mtab-tips">
              <h3>Особенности эксплуатации на линии</h3>
              <ul>{info.tips.map((t) => <li key={t}><Yes />{t}</li>)}</ul>
            </div>
          </div>
          <h3 className="mtab-h3">В работе на линии</h3>
          <div className="mtab-cards">
            {line.map(([ic, t, d]) => (
              <div key={t} className="mtab-card"><span className="mtab-ico"><Ico k={ic} /></span><b>{t}</b><p>{d}</p></div>
            ))}
          </div>
          {seo && (
            <details className="mtab-more">
              <summary>Подробнее о модели</summary>
              <div className="mtab-seo" dangerouslySetInnerHTML={{ __html: seo }} />
            </details>
          )}
        </div>

        {/* 2. Комплектация */}
        <div className="mtab-panel" role="tabpanel" id="mtab-p1" aria-labelledby="mtab-t1" hidden={tab !== 1}>
          <div className="mtab-head">
            <h2 className="display">Комплектации {name}</h2>
            {multi && (
              <div className="mtab-tools">
                <button type="button" className="pill" aria-pressed={diff} onClick={() => setDiff((v) => !v)}>Только отличия</button>
                <button type="button" className="pill" aria-pressed={cmp} onClick={() => setCmp((v) => !v)}>{cmp ? "Сравнение включено" : "Сравнить комплектации"}</button>
              </div>
            )}
          </div>
          <div className="mtab-trims">{trims.map((t, i) => trimCard(t, i, cmp && multi))}</div>
          {!(cmp && multi) && (() => {
            const d = Array.isArray(info.desc) ? info.desc[sel] : info.desc;
            return d ? <p className="mtab-desc">{d}</p> : null;
          })()}
          {cmp && multi ? (
            <div className="mtab-cmp">
              <table>
                <thead><tr><th>Опция</th>{picked.map((i) => <th key={i}>{label(trims[i])}<small className="mono">от {rub(minP(trims[i]))}</small></th>)}</tr></thead>
                <tbody>
                  {groups.map(([g, items]) => [
                    <tr key={g} className="mtab-cmp-g"><td colSpan={picked.length + 1}>{g}</td></tr>,
                    ...items.map((o) => <tr key={g + optName(o)}><td>{optName(o)}</td>{picked.map((i) => <td key={i}>{hasI(o, i) ? <Yes /> : <span className="mtab-no">—</span>}</td>)}</tr>),
                  ])}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mtab-eq">
              {groups.map(([g, items]) => (
                <div key={g}>
                  <h3>{g}</h3>
                  <ul>{items.map((o) => (hasI(o, sel) ? <li key={optName(o)}><Yes />{optName(o)}</li> : <li key={optName(o)} className="mtab-off"><span className="mtab-no">—</span><s>{optName(o)}</s></li>))}</ul>
                </div>
              ))}
            </div>
          )}
          <p className="mtab-note">Оснащение указано по данным производителя и дилеров. У конкретной машины парка комплектация может отличаться — уточняйте у менеджера.</p>
        </div>

        {/* 3. Условия */}
        <div className="mtab-panel" role="tabpanel" id="mtab-p2" aria-labelledby="mtab-t2" hidden={tab !== 2}>
          <div className="mtab-terms">
            <div>
              <h2 className="display">{buy ? "Как устроен договор выкупа" : "Как устроена аренда"}</h2>
              <p className="mtab-lead">{buy ? "Условия фиксируются в индивидуальном договоре на каждую машину: платёж, срок и график не меняются до конца выкупа." : "Вы выбираете график работы и платите фиксированную сумму в сутки. Машина готова к выходу на линию в день получения."}</p>
              {n > 1 && <div className="mtab-trims mtab-trims-s">{trims.map((t, i) => trimCard(t, i, false))}</div>}
              {rows.length > 1 && (
                <div className="mtab-terms-k" role="group" aria-label={buy ? "Срок выкупа" : "График"}>
                  {rows.map((r, i) => <button key={r.k} type="button" className="pill" aria-pressed={ti === i} onClick={() => setTerm(i)}>{r.k}</button>)}
                </div>
              )}
              {row && (
                <div className="mtab-calc">
                  <span className="mtab-calc-l">{buy ? "Ориентир по выбранному графику" : "Стоимость по выбранному графику"} ({[n > 1 ? label(cur) : "", row.k].filter(Boolean).join(", ")})</span>
                  <div className="mtab-calc-row">
                    <div><small>В сутки</small><b>{rub(row.p)}</b></div>
                    {buy ? <div><small>За 30 дней</small><b>{rub(row.p * 30)}</b></div> : <div><small>Залог</small><b>Без залога</b></div>}
                  </div>
                </div>
              )}
            </div>
            <div className="mtab-tips">
              <h3>{buy ? "Ключевые пункты договора и платежей" : "Ключевые условия аренды"}</h3>
              <ul>
                {(buy
                  ? ["Фиксированный платёж в сутки на весь срок договора", "Работа в любом парке и агрегаторе, комиссия нашего парка — 3%", "Пробег не ограничен", "7 выходных после полугода работы, 14 дней — после года"]
                  : [graphs ? "Графики 7/0, 6/1 и 5/2 — сами выбираете, сколько выходных в неделю" : "Чем дольше срок аренды, тем ниже цена за сутки", "Без залога и скрытых платежей", "Подключение к Яндекс Go и другим агрегаторам через наш парк", buyHref ? "Эту машину можно взять и под выкуп" : "Помощь менеджера на всех этапах"]
                ).map((t) => <li key={t}><Yes />{t}</li>)}
              </ul>
            </div>
          </div>
          <div className="mtab-cards">
            {(buy
              ? ([
                  ["money", "Рассрочка первого взноса", dep ? `Первый взнос ${rub(dep)} можно разбить на части по согласованию с менеджером в офисе.` : "Выкуп без первоначального взноса — платите только ежедневный платёж."],
                  ["route", "Досрочное закрытие и переход в собственность", "Выкуп можно закрыть досрочно. После последнего платежа машина оформляется на вас."],
                  ["shield", "Готовность к выходу на линию", "Действующий полис ОСАГО в подарок и разрешение на работу в такси — можно сразу выходить на линию."],
                  ["wrench", "Обслуживание и защита от простоя", "ТО у партнёров парка. При ремонте, ДТП или болезни выкуп можно временно приостановить."],
                ] as [Icon, string, string][])
              : ([
                  ["shield", "ОСАГО и разрешение такси", "Машина выходит на линию со страховкой и разрешением на работу в такси."],
                  ["wrench", "Техническое обслуживание", "Плановое ТО проходит в сервисе парка — следить за регламентом не нужно."],
                  ["clock", "Поддержка 24/7", "Помогаем при ДТП, поломке и с любыми вопросами в любое время суток."],
                  ["star", "Первый день — бесплатно", "Дарим первый день аренды новым водителям Car City."],
                ] as [Icon, string, string][])
            ).map(([ic, t, d]) => <div key={t} className="mtab-card"><span className="mtab-ico"><Ico k={ic} /></span><b>{t}</b><p>{d}</p></div>)}
          </div>
          {!buy && buyHref && <p className="mtab-note"><a href={buyHref}>Условия выкупа {name} →</a></p>}
        </div>

        {/* 4. Характеристики */}
        <div className="mtab-panel" role="tabpanel" id="mtab-p3" aria-labelledby="mtab-t3" hidden={tab !== 3}>
          <h2 className="display">Технические характеристики</h2>
          <div className="mtab-specs">
            {([["Двигатель и динамика", info.engine], ["Габариты, салон и ходовая", info.body]] as const).filter(([, l]) => l.length).map(([g, l]) => (
              <div key={g}>
                <h3>{g}</h3>
                <dl>{l.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              </div>
            ))}
          </div>
          <p className="mtab-note">Характеристики — по данным производителя для версии, которая есть в парке.</p>
        </div>
      </div>
    </section>
  );
}
