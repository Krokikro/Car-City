import { fleet } from "@/lib/fleet";
import { homeText } from "@/lib/home-text";
import { asset, href, type Lang } from "@/lib/i18n";
import type { Block, Btn } from "@/lib/blocks";
import { company } from "@/lib/content";
import { FleetTile } from "../home/FleetGrid";
import { Crumbs } from "./PageParts";
import { TradePay } from "./TradePay";
import { nb } from "./VykupParts";

// Страница «Трейд-ин» (/trade-in, макет «Car City Trade-in», 30.12.2026). Тексты — из content/pages/trade-in.md,
// их правят в админке (Страницы → Трейд-ин): заголовки блоков, шаги, пример расчёта, список машин, вопросы.
// Выгоды и условия выкупа рисуются теми же компонентами, что на странице «Выкуп».

type Sec = Extract<Block, { t: "section" }>;
const strip = (h: string) => h.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const paras = (html: string) => [...html.matchAll(/<p(?: [^>]*)?>([\s\S]*?)<\/p>/g)].map((m) => m[1]).filter((p) => strip(p) && !/class="btn/.test(p));

export const TRADE_IN_PATH = "/trade-in";
export const isTradeIn = (path: string) => path.toLowerCase() === TRADE_IN_PATH;

/** Первый экран: надзаголовок, H1, текст, две кнопки, фото «ключи из рук в руки» */
export function TradeHero({ h1, crumbs, path, paras: ps, btns, lang }: { h1: string; crumbs: string[]; path: string; paras: string[]; btns: Btn[]; lang: Lang }) {
  return (
    <section className="tih" aria-labelledby="tih-h1">
      <picture className="tih-img" aria-hidden="true">
        <source type="image/avif" srcSet={`${asset("/pages/trade-in-hero-640.avif")} 640w, ${asset("/pages/trade-in-hero-1200.avif")} 1200w`} sizes="(max-width: 860px) 100vw, 50vw" />
        <img src={asset("/pages/trade-in-hero-1200.webp")} srcSet={`${asset("/pages/trade-in-hero-640.webp")} 640w, ${asset("/pages/trade-in-hero-1200.webp")} 1200w`} sizes="(max-width: 860px) 100vw, 50vw" alt="" width={1200} height={1200} fetchPriority="high" decoding="async" />
      </picture>
      <div className="wrap tih-in">
        <Crumbs items={crumbs} path={path} lang={lang} />
        <p className="mono tih-eye">Трейд-ин в Car City</p>
        <h1 id="tih-h1" className="display tih-h1">{h1}</h1>
        {ps.map((p, i) => <p key={i} className="tih-lead" dangerouslySetInnerHTML={{ __html: nb(p) }} />)}
        {btns.length > 0 && (
          <div className="tih-btns">
            {btns.map((b, i) => (
              <a key={i} className={`btn btn-lg ${i === 0 ? "btn-primary" : "btn-ghost"}`} href={b.href.startsWith("#") ? b.href : href(b.href, lang)}>{b.label}</a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** «Как проходит трейд-ин»: шаги из подзаголовков H3 и абзацев под ними */
export function TradeSteps({ b }: { b: Sec }) {
  const steps = [...b.html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*((?:<p>[\s\S]*?<\/p>\s*)*)/g)].map((m) => ({ t: strip(m[1]), d: paras(m[2]) }));
  return (
    <section className="section tis">
      <div className="wrap">
        <h2 className="display tis-title" data-split>{b.title}</h2>
        <ol className="tis-grid" data-reveal-stagger>
          {steps.map((s, i) => (
            <li key={i} className="tis-step">
              <span className="mono tis-n">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="tis-h">{s.t}</h3>
              {s.d.map((p, j) => <p key={j} dangerouslySetInnerHTML={{ __html: nb(p) }} />)}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** «Как изменится платёж»: текст слева, пример расчёта с ползунком справа */
export function TradePaySec({ b }: { b: Sec }) {
  const ps = paras(b.html);
  const lead = ps[0] ?? "";
  const t = strip(lead).replace(/\s/g, "");
  const base = Number(t.match(/(\d{3,6})₽всутки/)?.[1] ?? 3500);
  const days = Number(t.match(/на(\d{2,4})дн/)?.[1] ?? 730);
  return (
    <section className="section tip">
      <div className="wrap tip-grid">
        <div className="tip-text">
          <h2 className="display" data-split>{b.title}</h2>
          {lead && <p className="tip-lead" dangerouslySetInnerHTML={{ __html: nb(lead) }} />}
        </div>
        <TradePay base={base} days={days} note={ps[1] ? strip(ps[1]) : undefined} />
      </div>
    </section>
  );
}

/** «Авто под выкуп»: машины из списка ссылок блока — карточками как в каталоге выкупа */
export function TradeCars({ b, lang }: { b: Sec; lang: Lang }) {
  const links = [...b.html.matchAll(/<li>[\s\S]*?href="([^"]+)"[\s\S]*?<\/li>/g)].map((m) => m[1].toLowerCase().replace(/\/+$/, ""));
  const cars = links.map((l) => fleet.find((c) => c.buy?.toLowerCase() === l)).filter((c): c is NonNullable<typeof c> => !!c);
  const sub = paras(b.html)[0];
  const t = homeText(lang).fleet;
  const more = b.btns[0];
  return (
    <section className="section tic">
      <div className="wrap">
        <h2 className="display" data-split>{b.title}</h2>
        {sub && <p className="tic-sub" dangerouslySetInnerHTML={{ __html: nb(sub) }} />}
        <div className="ft-grid tic-grid">
          {cars.map((m, i) => <FleetTile key={m.slug} m={{ ...m }} t={t} lang={lang} i={i} buyOnly />)}
        </div>
        {more && (
          <div className="tic-more">
            <a className="btn btn-primary" href={href(more.href, lang)}>{more.label}</a>
          </div>
        )}
      </div>
    </section>
  );
}

/** «Запишитесь на оценку»: заголовок слева, текст и кнопки (заявка + телефон) справа */
export function TradeCta({ b }: { b: Sec }) {
  const ps = paras(b.html);
  const btn = b.btns[0];
  const tel = company.phones?.[0];
  return (
    <section className="section tia">
      <div className="wrap tia-grid">
        <h2 className="display" data-split>{b.title}</h2>
        <div className="tia-body">
          {ps.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: nb(p) }} />)}
          <div className="tia-btns">
            <a className="btn btn-primary" href={btn?.href ?? "#zayavka"} data-lead="buyout">{btn?.label ?? "Оставить заявку"}</a>
            {tel && <a className="btn btn-ghost" href={`tel:${tel.replace(/[^\d+]/g, "")}`}>{tel}</a>}
          </div>
        </div>
      </div>
      <div className="tia-floor" aria-hidden="true" />
    </section>
  );
}
