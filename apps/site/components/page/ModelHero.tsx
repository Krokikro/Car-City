import type { Btn } from "@/lib/blocks";
import { Crumbs, Buttons } from "./PageParts";
import { loc } from "@/lib/ui-terms";
import { ModelStage } from "./ModelStage";
import { href, type Lang } from "@/lib/i18n";
import { ui } from "@/lib/ui";
import type { Panels } from "@/lib/model-panels";
import type { SaleChip } from "@/lib/prices";
import { company } from "@/lib/content";
import type { TrimView } from "@/lib/trims";
import type { PriceTable } from "@/lib/model-panels";
import { TrimPicker } from "./TrimPicker";

// Кнопка «Забронировать через бота» в карточках аренды (правка 20.11.2026). Ссылка — админка: Контакты → «Бот для бронирования».
const BOT_T: Record<string, string> = { ru: "Забронировать через бота", en: "Book via Telegram bot", ky: "Бот аркылуу брондоо", kk: "Бот арқылы брондау", uz: "Bot orqali bron qilish" };

const TRIM_T: Record<string, string> = { ru: "Комплектация", en: "Trim", ky: "Комплектация", kk: "Жинақтама", uz: "Komplektatsiya" };

// значки к строкам «Деталей»: по названию характеристики
const DETAIL_ICONS: [RegExp, string][] = [
  [/двигат|engine|қозғалт|кыймылдаткыч|dvigatel/i, "M4 10h2V8h3V6h6v2h2l2 3h1v6h-1l-2 2H9l-2-2H6v-3H4z"],
  [/короб|кпп|gear|transm|беріл|uzat/i, "M6 5v14M12 5v14M18 5v7H6"],
  [/год|year|жыл|yil/i, "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4"],
  [/расход|fuel|отын|күйүүчү|yoqilg/i, "M6 20V5a1 1 0 011-1h7a1 1 0 011 1v15M4 20h13M15 9h2l2 2v6a1.5 1.5 0 01-3 0v-3h-2M8 8h5"],
  [/привод|drive|жетек|айдоо|uzatma|privod/i, "M12 3a9 9 0 100 18 9 9 0 000-18zM12 9a3 3 0 100 6 3 3 0 000-6zM12 3v6M12 15v6M3 12h6M15 12h6"],
  [/график|schedule|кесте|график|jadval/i, "M12 8v4l3 2M12 21a9 9 0 100-18 9 9 0 000 18z"],
  [/класс|class|сынып|класс|sinf/i, "M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.3l6-.8z"],
];
const DetailIco = ({ k }: { k: string }) => {
  const d = DETAIL_ICONS.find(([re]) => re.test(k))?.[1] ?? "M5 12l4 4 10-10";
  return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
};

export function ModelHero(p: {
  h1: string; name: string; slug: string; cls?: string; mode?: "arenda" | "vykup"; twin?: string; path: string;
  crumbs: string[]; specs: string[]; price?: string; oldPrice?: number; chips?: SaleChip[]; btns: Btn[]; gallery: string[]; lang?: Lang; panels?: Panels; trims?: TrimView[];
}) {
  const lang = p.lang ?? "ru";
  const t = ui(lang);
  const priceNum = p.price?.match(/(\d[\d\s]*\d|\d)/)?.[1].replace(/\s/g, "");
  const priceTail = p.price?.replace(/^[^\d]*[\d\s]+/, "").trim();
  const trims = p.trims && p.trims.length > 1 ? p.trims : undefined;
  return (
    <section className="mdl-hero" aria-labelledby="pg-h1" data-trim-sel={trims ? 0 : undefined}>
      <div className="mdl-glow" aria-hidden="true" />
      <div className="wrap mdl-grid">
        <div className="mdl-copy">
          <Crumbs items={p.crumbs} path={p.path} lang={lang} />
          <div className="mdl-switch" role="tablist" aria-label={t.mode}>
            {(["arenda", "vykup"] as const).map((m) => {
              const on = p.mode === m;
              const to = on || !p.twin ? undefined : href(p.twin, lang);
              const label = m === "arenda" ? t.rent : t.buy;
              return to ? <a key={m} href={to} role="tab" aria-selected="false">{label}</a> : <span key={m} role="tab" aria-selected={on} aria-disabled={!on}>{label}</span>;
            })}
          </div>
          <h1 id="pg-h1" className={`display mdl-h1${p.h1.length > 30 ? " h1-long" : ""}`} data-split>{p.h1}</h1>
          {p.specs.length > 0 && !p.panels?.details.length && (
            <ul className="mdl-specs" data-reveal-stagger>
              {p.specs.map((s) => <li key={s}>{s}</li>)}
            </ul>
          )}
          {trims && <TrimPicker names={trims.map((x) => x.name)} label={TRIM_T[lang] ?? TRIM_T.ru} />}
          {p.price && (
            <p className="mdl-price" data-reveal data-trim={trims ? 0 : undefined}>
              {t.from && <span className="mono">{t.from}</span>}
              {priceNum ? <span className="b" data-count={priceNum} data-suffix=" ₽">{Number(priceNum).toLocaleString("ru-RU")} ₽</span> : <span className="b">{p.price}</span>}
              {priceTail && <small>{priceTail.replace(/^₽\s*/, "")}</small>}
              {p.oldPrice && priceNum && p.oldPrice > Number(priceNum) ? <s className="mdl-old">{p.oldPrice.toLocaleString("ru-RU")} ₽</s> : null}
            </p>
          )}
          {p.price && trims?.slice(1).map((x, k) => (
            <p key={x.name} className="mdl-price" data-trim={k + 1}>
              {t.from && <span className="mono">{t.from}</span>}
              <span className="b">{x.price.toLocaleString("ru-RU")} ₽</span>
              {priceTail && <small>{priceTail.replace(/^₽\s*/, "")}</small>}
            </p>
          ))}
          {p.chips && p.chips.length > 0 && (
            <p className="mdl-sales">{p.chips.map((c) => <span key={c.text} className={`ft-sale mdl-sale sale-${c.kind}`}><i aria-hidden="true">%</i>{c.text}</span>)}</p>
          )}
          <Buttons btns={p.btns} />
          {p.mode !== "vykup" && company.rentBot && (
            <a className="btn btn-lg btn-bot" href={company.rentBot} target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.94 4.3 18.7 19.56c-.24 1.08-.88 1.35-1.78.84l-4.93-3.63-2.38 2.29c-.26.26-.48.48-.99.48l.35-5.02 9.14-8.26c.4-.35-.09-.55-.62-.2L6.2 13.17l-4.86-1.52c-1.06-.33-1.08-1.06.22-1.57L20.55 2.8c.88-.33 1.65.2 1.39 1.5z" fill="currentColor" /></svg>
              {BOT_T[lang] ?? BOT_T.ru}
            </a>
          )}
        </div>
        <ModelStage name={p.name} slug={p.slug} />
      </div>
      {p.panels && (p.panels.price || p.panels.details.length > 0) && (
        <div className="wrap mdl-panels" data-reveal-stagger>
          {p.panels.price && (
            <section className="mp mp-price" aria-label={loc(lang, "Цена")}>
              <p className="mp-title mono">{loc(lang, p.mode === "vykup" ? "Условия выкупа" : "Цена аренды")}</p>
              {trims
                ? trims.map((x, k) => <PriceTbl key={x.name} tb={k === 0 ? p.panels!.price! : x.table ?? p.panels!.price!} trim={k} />)
                : <PriceTbl tb={p.panels.price} />}
            </section>
          )}
          {p.panels.details.length > 0 && (
            <section className="mp mp-details" aria-label={loc(lang, "Детали")}>
              <p className="mp-title mono">{loc(lang, "Детали")}</p>
              <dl>
                {p.panels.details.map(([k, v]) => <div key={k}><dt><DetailIco k={k} />{k}</dt><dd>{v}</dd></div>)}
              </dl>
            </section>
          )}
        </div>
      )}
    </section>
  );
}

function PriceTbl({ tb, trim }: { tb: PriceTable; trim?: number }) {
  return (
    <table data-trim={trim}>
      <thead><tr>{tb.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>
        {tb.rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row" dangerouslySetInnerHTML={{ __html: c }} /> : <td key={j} dangerouslySetInnerHTML={{ __html: c }} />))}</tr>
        ))}
      </tbody>
    </table>
  );
}
