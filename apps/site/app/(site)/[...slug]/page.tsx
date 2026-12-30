import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { log404 } from "@/lib/notfound-log";
import { refreshOverlay, draftOverlay, pageKey } from "@/lib/admin/overlay";
import { commentsOf } from "@/lib/articles/social";
import { allDocs, getDoc, twinOf, articles, type Doc } from "@/lib/docs";
import { parseDoc, parseReviews, type Block } from "@/lib/blocks";
import { siteReviews } from "@/lib/reviews";
import { ReviewsWall } from "@/components/page/ReviewsWall";
import { fleet, type FleetCar } from "@/lib/fleet";
import { saleChips, hasRent, hasBuy } from "@/lib/prices";
import { trimsOf, trimRows, trimDescs } from "@/lib/trims";
import { INFO, LINE, RATINGS } from "@/lib/model-info";
import { ModelTabs } from "@/components/page/ModelTabs";
import { syncPriceTables } from "@/lib/price-sync";
import { carImages } from "@/lib/car-images";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StickyCta } from "@/components/StickyCta";
import { HtmlLang } from "@/components/HtmlLang";
import { FinalCta } from "@/components/home/FinalCta";
import { Steps, Requirements } from "@/components/home/Steps";
import { VykupBenefits, VykupConditions, savingsHtml } from "@/components/page/VykupParts";
import { BenefitsView, FleetNotes, PriceTable } from "@/components/page/ClassParts";
import { TariffCards } from "@/components/page/TariffCards";
import { TradeHero, TradeSteps, TradePaySec, TradeCars, TradeCta, isTradeIn } from "@/components/page/TradeInParts";
import { Reviews } from "@/components/home/Reviews";
import { tariffsOf } from "@/lib/terms";
import { homeText } from "@/lib/home-text";
import { Calculator } from "@/components/home/Calculator";
import { Trust } from "@/components/home/Trust";
import { HomePage } from "@/components/home/HomePage";
import { FleetGrid } from "@/components/home/FleetGrid";
import { GiftCta, isGift } from "@/components/page/GiftCta";
import { PageHero, CarCards, Section, Faq, type HeroStat } from "@/components/page/PageParts";
import { ModelHero } from "@/components/page/ModelHero";
import { ModelText, ModelCta } from "@/components/page/ModelParts";
import { modelPanels } from "@/lib/model-panels";
import { ArticleView, NewsGrid } from "@/components/page/Articles";
import { SitemapView } from "@/components/page/SitemapView";
import { ContactView } from "@/components/page/ContactView";
import { AboutView } from "@/components/page/AboutView";
import { KlubView } from "@/components/page/KlubView";
import { TermsView } from "@/components/page/TermsView";
import { termsOf } from "@/lib/terms";
import { LANGS, isLang, href as langHref, type Lang } from "@/lib/i18n";
import { homeMeta } from "@/lib/meta";
import { buildMeta, extraLd } from "@/lib/seo";
import { hasGen } from "@/components/GenImage";
import { ui } from "@/lib/ui";
import { BIZ_PATH } from "@/lib/content";
import { carLd, carListLd, businessLd } from "@/lib/schema-org";

// Содержимое можно менять из админки: новые адреса собираются по первому заходу, готовые страницы обновляются после публикации
export const dynamicParams = true;
export const revalidate = 300;

async function overlayNow() {
  return (await draftMode()).isEnabled ? draftOverlay() : refreshOverlay();
}

// Русские страницы — по адресам старого сайта, переводы — те же адреса под /en, /ky, /kk, /uz
export function generateStaticParams() {
  const out: { slug: string[] }[] = [];
  for (const lang of LANGS) {
    const pre = lang === "ru" ? [] : [lang];
    if (lang !== "ru") out.push({ slug: [lang] }, { slug: [lang, "sitemap"] });
    for (const p of allDocs(lang).keys()) if (p !== "/") out.push({ slug: [...pre, ...p.toLowerCase().split("/").filter(Boolean)] });
  }
  return out;
}

function resolve(slug: string[]): { lang: Lang; path: string } {
  const seg = slug.map((s) => decodeURIComponent(s));
  const lang = isLang(seg[0]) && seg[0] !== "ru" ? (seg.shift() as Lang) : "ru";
  return { lang, path: "/" + seg.join("/") };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const { lang, path } = resolve((await params).slug);
  const ov = await overlayNow();
  if (path === "/") { const h = homeMeta(lang); return buildMeta({ ov, lang, path: "/", title: String((h.title as { absolute: string }).absolute), description: String(h.description) }); }
  if (path === "/sitemap") return buildMeta({ ov, lang, path, title: ui(lang).sitemap });
  const doc = getDoc(path, lang, ov);
  if (!doc) return {};
  const slug = doc.path.split("/").pop() ?? "";
  return buildMeta({ ov, lang, path: doc.path, title: doc.title, description: doc.description, h1: doc.h1, kind: doc.kind, untranslated: lang !== "ru" && doc.lang !== lang, image: doc.kind === "article" && hasGen("news", slug) ? `/news/${slug}-1200.webp` : undefined });
}

// Какие машины показать в шапке раздела: по классу из адреса или по марке из заголовка
const CLASS_OF: [RegExp, string][] = [[/biznes/, "biznes"], [/komfort-?pl/, "komfort-plus"], [/komfort/, "komfort"], [/ekonom/, "ekonom"], [/gruzov/, "gruzovoy"]];
function heroCars(doc: Doc) {
  // на страницах аренды не показываем машины, которые есть только под выкуп
  const withPhoto = fleet.filter((f) => carImages[f.slug] && (f.rent || doc.path.startsWith("/vykup")));
  const cls = CLASS_OF.find(([re]) => re.test(doc.path))?.[1];
  const brand = doc.path.match(/^\/(kia|chery)-/)?.[1];
  const pick = brand ? withPhoto.filter((f) => f.slug.startsWith(brand)) : cls ? withPhoto.filter((f) => f.cls === cls) : doc.path === "/vykup" ? withPhoto : [];
  return pick.map((f) => ({ slug: f.slug, name: f.name }));
}

// Видео в шапке страниц классов и выкупа (сгенерированы в Higgsfield, public/classes)
const VIDEO_OF: [RegExp, string][] = [
  [/^\/vykup\/ekonom/, "ekonom"], [/^\/vykup\/komfort-pl/, "komfort-plus"], [/^\/vykup\/komfort/, "komfort"], [/^\/vykup\/?$/, "vykup"],
  [/^\/ekonom/, "ekonom"], [/^\/kia-/, "ekonom"], [/^\/komfortplus/, "komfort-plus"], [/^\/komfort/, "komfort"], [/^\/chery-/, "komfort"],
  [/^\/gruzov/, "gruzovoy"], [/^\/arenda-taksi-ip/, "komfort-plus"],
];
const STAT_T: Record<string, { models: string; from: string; pre: string; day: string; fast: string; fastV: string; fastU: string; gift: string; giftV: string; giftU: string; rest: string; restV: string; restU: string }> = {
  ru: { models: "Моделей", from: "Цена", pre: "от", day: "₽ в сутки", fast: "Выдача", fastV: "В день", fastU: "заявки", gift: "Первый день", giftV: "0 ₽", giftU: "бесплатно", rest: "Отпуск", restV: "14 дней", restU: "в году" },
  en: { models: "Models", from: "Price", pre: "from", day: "₽ / day", fast: "Pick-up", fastV: "Same day", fastU: "as you apply", gift: "First day", giftV: "Free", giftU: "on rent", rest: "Vacation", restV: "14 days", restU: "a year" },
  kk: { models: "Модельдер", from: "Баға", pre: "", day: "₽/тәулік бастап", fast: "Беру", fastV: "Өтінім", fastU: "күні", gift: "Бірінші күн", giftV: "0 ₽", giftU: "тегін", rest: "Демалыс", restV: "14 күн", restU: "жылына" },
  ky: { models: "Моделдер", from: "Баасы", pre: "", day: "₽/суткадан", fast: "Берүү", fastV: "Кайрылган", fastU: "күнү", gift: "Биринчи күн", giftV: "0 ₽", giftU: "акысыз", rest: "Эс алуу", restV: "14 күн", restU: "жылына" },
  uz: { models: "Modellar", from: "Narx", pre: "", day: "₽/kundan", fast: "Berish", fastV: "Ariza", fastU: "kuni", gift: "Birinchi kun", giftV: "0 ₽", giftU: "bepul", rest: "Dam olish", restV: "14 kun", restU: "yiliga" },
};
function heroStats(doc: Doc, cars: { slug: string }[], lang: Lang): HeroStat[] {
  if (!cars.length) return [];
  const t = STAT_T[lang] ?? STAT_T.ru;
  const buy = doc.path.startsWith("/vykup");
  const prices = cars.map((c) => { const f = fleet.find((x) => x.slug === c.slug); return (buy ? f?.buyPrice : f?.price) ?? 0; }).filter(Boolean);
  const min = prices.length ? Math.min(...prices) : 0;
  return [
    { k: t.models, v: String(cars.length), i: "car" },
    ...(min ? [{ k: t.from, pre: t.pre, v: min.toLocaleString("ru-RU"), u: t.day, i: "tag" as const }] : []),
    { k: t.fast, v: t.fastV, u: t.fastU, i: "bolt" },
    buy ? { k: t.rest, v: t.restV, u: t.restU, i: "sun" } : { k: t.gift, v: t.giftV, u: t.giftU, i: "gift" },
  ];
}

function eyebrowOf(doc: Doc, lang: Lang) {
  const t = ui(lang);
  if (doc.path.startsWith("/vykup")) return t.buy;
  if (doc.path.startsWith("/novosti")) return t.news;
  return "Car City";
}

// Цена «от …» в шапке модели, когда её нет во вступлении страницы (у части арендных моделей она стояла в блоке «Детали»)
const IP_CATALOG: Partial<Record<Lang, string>> = { ru: "Автомобили в аренду для ИП", en: "Cars for rent for sole proprietors", kk: "ЖК үшін жалға көліктер", ky: "ЖИ үчүн ижарага унаалар", uz: "YaTT uchun ijaraga avtomobillar" };
const SIMILAR_RE = /^(Похожие авто|Similar cars|Ұқсас көліктер|Окшош унаалар|Oʻxshash avtomobillar)/i;
const SIMILAR_T: Partial<Record<Lang, string>> = { ru: "Похожие авто", en: "Similar cars", kk: "Ұқсас көліктер", ky: "Окшош унаалар", uz: "Oʻxshash avtomobillar" };

/** До 4 машин того же класса (не хватает — ближайшие по цене), в том же формате: аренда или выкуп */
function similarHtml(car: FleetCar, buy: boolean, lang: Lang) {
  const ok = (c: FleetCar) => c.slug !== car.slug && (buy ? hasBuy(c) && !!c.buy : hasRent(c));
  const price = (c: FleetCar) => (buy ? c.buyPrice ?? 0 : c.price);
  const base = price(car) || car.price;
  const near = (a: FleetCar, b: FleetCar) => Math.abs(price(a) - base) - Math.abs(price(b) - base);
  const same = fleet.filter((c) => ok(c) && c.cls === car.cls).sort(near);
  const rest = fleet.filter((c) => ok(c) && c.cls !== car.cls && (c.cls === "gruzovoy") === (car.cls === "gruzovoy")).sort(near);
  const list = [...same, ...rest].slice(0, 4);
  if (!list.length) return "";
  const t = ui(lang);
  return `<ul>${list.map((c) => `<li><a class="mt-sim" href="${langHref((buy ? c.buy : c.rent)!, lang)}">${c.name}</a> — ${[t.from, `${price(c).toLocaleString("ru-RU")}&nbsp;${t.perDay}`].filter(Boolean).join(" ")}</li>`).join("")}</ul>`;
}

function modelPrice(car: FleetCar | undefined, mode: string | undefined, lang: Lang): string | undefined {
  const v = mode === "vykup" ? car?.buyPrice : car && hasRent(car) ? car.price : car?.buyPrice;
  return v ? `${ui(lang).from} ${v} ${ui(lang).perDay}`.trim() : undefined;
}

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  const { lang, path } = resolve((await params).slug);
  const ov = await overlayNow();
  if (path === "/") return <HomePage lang={lang} />;
  if (path === "/sitemap")
    return (
      <>
        <HtmlLang lang={lang} />
        <Header />
        <SitemapView lang={lang} ov={ov} />
        <Footer lang={lang} />
      </>
    );
  const doc = getDoc(path, lang, ov);
  if (!doc) {
    // headers() здесь нельзя: страница статическая (ISR), иначе Next отдаст 500 вместо 404
    await log404(lang === "ru" ? path : `/${lang}${path}`, "");
    notFound();
  }
  const ld = extraLd(ov, lang, doc.path);
  let twin = twinOf(doc, lang, ov)?.path?.toLowerCase();
  const isModel = doc.kind === "model";
  const p = parseDoc(doc.body, { twin, model: isModel, lang });
  // таблицы цен по моделям — из единого источника цен
  for (const b of p.blocks) if (b.t === "section") b.html = syncPriceTables(b.html);
  const car = isModel ? fleet.find((f) => [f.rent, f.buy].some((x) => x?.toLowerCase() === doc.path.toLowerCase())) : undefined;
  const name = car?.name ?? p.crumbs[p.crumbs.length - 1] ?? doc.h1;
  // вторая опция (аренда ↔ выкуп) выключена в админке — убираем переключатель и ссылки на неё
  const twinOk = !car || (doc.mode === "vykup" ? hasRent(car) : hasBuy(car));
  if (!twinOk) twin = undefined;
  // «Похожие авто» — в каждой карточке аренды и выкупа, пункты — ссылки на карточки машин (правка SEO 25.11)
  if (isModel && car) {
    const sim = similarHtml(car, doc.mode === "vykup", lang);
    const at = p.blocks.findIndex((b) => b.t === "section" && SIMILAR_RE.test(b.title));
    if (at >= 0) {
      const b = p.blocks[at] as Extract<Block, { t: "section" }>;
      if (sim) b.html = sim; else p.blocks.splice(at, 1);
    } else if (sim) p.blocks.push({ t: "section", title: SIMILAR_T[lang] ?? "Похожие авто", html: sim, figs: [], btns: [] });
  }

  // табы «Об авто / Комплектация / Условия / Характеристики» (правка 16.12.2026) — на русских карточках машин с данными в lib/model-info.ts.
  // Текст «Об авто …» и характеристики из md уходят в таб (раскрывающийся блок «Подробнее о модели»), чтобы не дублировать их ниже.
  const tabInfo = isModel && car && lang === "ru" ? INFO[car.slug] : undefined;
  let tabSeo = "";
  if (tabInfo) {
    const TAB_RE = /^(Об авто|Технические характеристики|Характеристики|Технические параметры)/i;
    p.blocks = p.blocks.filter((b) => {
      if (b.t !== "section" || !TAB_RE.test(b.title)) return true;
      tabSeo += `<h3>${b.title}</h3>${b.html}`;
      return false;
    });
  }

  // у ленты новостей и стены отзывов вступление — это сам список, его рисуют отдельные компоненты
  const list = doc.path === "/novosti" || doc.path === "/reviews";
  const contact = doc.path === "/contact";
  const about = doc.path === "/o-nas";
  const terms = doc.path === "/usloviya" ? termsOf(p, lang) : undefined;
  const own = contact || about || !!terms;
  const classVideo = doc.kind !== "article" && !isModel ? VIDEO_OF.find(([re]) => re.test(doc.path))?.[1] : undefined;
  let n = 0;
  // страница выкупа: выгоды, условия и тарифы — крупными карточками (тексты те же)
  const vykup = doc.path === "/vykup";
  // страница «Трейд-ин» (30.12.2026): свои блоки по макету, выгоды и условия — как на странице выкупа
  const tradeIn = isTradeIn(doc.path);
  let si = 0;
  // Бизнес-класс: с 06.11.2026 есть и аренда, страница — по адресу старого сайта /klassyi-avtomobilej/biznes
  const bizPage = doc.path === BIZ_PATH;
  const buyPage = doc.path.startsWith("/vykup");
  const ipPage = doc.path === "/arenda-taksi-ip";
  const truckPage = /^\/gruzov/.test(doc.path);
  const classPage = (!!classVideo || bizPage) && !isModel && !vykup;
  let reqDone = false;
  let stepsDone = false;
  const steps = <Steps steps={homeText(lang).steps} variant={buyPage ? "buy" : "rent"} vehicle={/^\/gruzov/.test(doc.path) || doc.cls === "gruzovoy" ? "truck" : "taxi"} />;
  return (
    <>
      <HtmlLang lang={doc.lang} />
      <Header />
      <main id="main" className={`pg pg-${doc.kind}${doc.path.startsWith("/vykup") ? " pg-vykup" : ""}`}>
        {lang !== "ru" && doc.lang === "ru" && <p className="wrap pg-untranslated mono">{ui(lang).notTranslated}</p>}
        {doc.kind === "article" ? (
          <ArticleView doc={doc} p={p} lang={lang} updatedAt={ov.updated.get(pageKey(lang, doc.path.toLowerCase()))} comments={await commentsOf(doc.path)} related={articles(lang, ov).filter((a) => a.path !== doc.path).sort((a, b) => (b.date ?? "").split(".").reverse().join("").localeCompare((a.date ?? "").split(".").reverse().join(""))).slice(0, 3).map((a) => ({ path: a.path, h1: a.h1, date: a.date }))} />
        ) : isModel ? (
          <ModelHero h1={doc.h1} name={name} slug={car?.slug ?? ""} cls={doc.cls} mode={doc.mode} twin={twin} path={doc.path} crumbs={p.crumbs} specs={p.intro.specs} price={modelPrice(car, doc.mode, lang) ?? p.intro.price} oldPrice={car ? (doc.mode === "vykup" ? car.buyOld : car.old) : undefined} chips={car ? saleChips(car, lang, doc.mode === "vykup" ? "buy" : "rent") : []} btns={p.intro.btns.length ? p.intro.btns : [{ label: ui(lang).modelStart, href: "#zayavka" }]} gallery={doc.gallery} lang={lang} panels={modelPanels(p, car, doc.cls ? ui(lang).cls[doc.cls] ?? undefined : undefined, doc.mode, lang)} trims={trimsOf(car, doc.mode, lang)} />
        ) : tradeIn ? (
          <TradeHero h1={doc.h1} crumbs={p.crumbs} path={doc.path} paras={p.intro.paras} btns={p.intro.btns} lang={lang} />
        ) : (
          <PageHero eyebrow={eyebrowOf(doc, lang)} h1={doc.h1} crumbs={p.crumbs} path={doc.path} paras={list || own ? [] : p.intro.paras} btns={p.intro.btns} introHtml={list || own ? "" : p.intro.html} cars={heroCars(doc)} lang={lang} video={classVideo} stats={heroStats(doc, heroCars(doc), lang)} count={doc.path === "/novosti" ? articles(lang, ov).length : undefined} />
        )}
        {tabInfo && car && (
          <ModelTabs name={name} mode={doc.mode === "vykup" ? "vykup" : "arenda"} info={((d) => (d ? { ...tabInfo, desc: d } : tabInfo))(trimDescs(car, doc.mode))} line={LINE[car.cls] ?? LINE.komfort} rating={RATINGS[car.slug]} trims={trimRows(car, doc.mode)} seo={tabSeo || undefined} buyHref={doc.mode !== "vykup" && hasBuy(car) && car.buy ? langHref(car.buy, lang) : undefined} />
        )}
        {doc.path === "/novosti" && <NewsGrid src={doc.body} list={articles(lang, ov)} lang={lang} />}
        {doc.path === "/reviews" && <ReviewsWall items={await siteReviews(parseReviews(doc.body))} lang={lang} />}
        {contact && <ContactView lang={lang} />}
        {about && <AboutView p={p} lang={lang} />}
        {doc.path === "/klub" && <KlubView lang={lang} />}
        {terms && <TermsView terms={terms} lang={lang} />}
        {doc.kind !== "article" && !own &&
          p.blocks.map((b, i) => styled(b, i, (() => {
            // готовые блоки из конструктора в админке
            if (b.t === "form") return <FinalCta key={i} lang={lang} />;
            if (b.t === "video") return <VideoBlock key={i} title={b.title} src={b.src} n={n++} />;
            if (b.t === "steps") { stepsDone = true; return <Fragment key={i}>{steps}</Fragment>; }
            if (b.t === "reqs") { reqDone = true; return <Requirements key={i} req={homeText(lang).requirements} />; }
            if (b.t === "reviews") return <Reviews key={i} lang={lang} t={homeText(lang).reviews} />;
            if (b.t === "cards")
              return (
                <Fragment key={i}>
                  {/* «Авто под выкуп»: каталог как на главной — сначала популярные, остальные по фильтру классов */}
                  {vykup ? <FleetGrid t={homeText(lang).fleet} lang={lang} cars={fleet.map((c) => ({ ...c }))} buyOnly title={ui(lang).vykupCatalog} />
                    // «Аренда такси для ИП»: каталог аренды — цены и кнопки аренды (раньше карточки вели на выкуп, правка 08.12.2026)
                    : ipPage ? <FleetGrid t={homeText(lang).fleet} lang={lang} cars={fleet.map((c) => ({ ...c }))} rentOnly title={IP_CATALOG[lang] ?? IP_CATALOG.ru} />
                    : <CarCards groups={b.groups} lang={lang} />}
                  {/* «Аренда такси для ИП»: требования к водителям сразу под машинами */}
                  {ipPage && !reqDone && (reqDone = true) && <Requirements req={homeText(lang).requirements} />}
                </Fragment>
              );
            if (b.t === "calculator") return <Calculator key={i} t={homeText(lang).calculator} classes={homeText(lang).fleet.classes} cars={fleet.map((c) => ({ ...c }))} initial={isModel ? car?.cls : undefined} carSlug={isModel && doc.mode !== "vykup" ? car?.slug : undefined} />;
            if (b.t === "trust")
              return (
                <Fragment key={i}>
                  <Trust lang={lang} t={homeText(lang).trust} buy={buyPage} />
                  {vykup && steps}
                </Fragment>
              );
            if (b.t === "faq") return <Faq key={i} b={b} lang={lang} />;
            if (doc.path === "/novosti") return null;
            // страница модели: блоки с тем же текстом, но в общей подаче сайта (калькулятор, дорога «3 шага», требования, преимущества)
            if (isModel) {
              const t = b.title;
              if (/^(Детали|Details|Мәліметтер|Маалымат|Tafsilotlar)$/i.test(t)) return null; // цена и кнопка уже в шапке модели
              if (/(Рассчитайте свой заработок|Calculate your earnings|табысыңызды есептеңіз|эсептеңиз|daromadingizni hisoblang)/i.test(t))
                return <Calculator key={i} t={homeText(lang).calculator} classes={homeText(lang).fleet.classes} cars={fleet.map((c) => ({ ...c }))} initial={car?.cls} carSlug={doc.mode === "vykup" ? undefined : car?.slug} />;
              if (/(за 3 шага|in 3 steps|3 қадамда|3 кадамда|3 qadamda)/i.test(t)) { stepsDone = true; return <Fragment key={i}>{steps}</Fragment>; }
              if (/^(Требования к водител|Driver requirements|Жүргізушіге қойылатын|Айдоочуга коюлган|Haydovchiga)/i.test(t)) { reqDone = true; return <Requirements key={i} req={homeText(lang).requirements} />; }
              if (/^(Не нашли то|Готовы начать|Didn.t find|Іздегеніңізді|Издегениңизди|Izlaganingizni)/i.test(t)) return <ModelCta key={i} b={b} />;
              if (/(Преимущества|Почему с нами|Почему водители|Почему выбирают Car City|Почему с Car City|вы получаете|Что получает водитель|Benefits|Why is it worth|Why drivers|артықшылық|артыкчылык|afzallik|Неге бізбен|Эмне үчүн биз|Nega biz)/i.test(t) && /<(ul|ol)/.test(b.html) && !/<table/.test(b.html))
                return <BenefitsView key={i} b={b} n={n++} lang={lang} cta={!/^Дополнительные/i.test(t)} />;
              return <ModelText key={i} b={b} n={n++} twinOk={twinOk} />;
            }
            if (tradeIn) {
              const t = b.title;
              if (/^Как проходит/i.test(t)) return <TradeSteps key={i} b={b} />;
              if (/^Как изменится/i.test(t)) return <TradePaySec key={i} b={b} />;
              if (/^Авто под выкуп/i.test(t)) return <TradeCars key={i} b={b} lang={lang} />;
              if (/^Ваша выгода/i.test(t) && /class="tiles"/.test(b.html)) return <VykupBenefits key={i} b={b} n={n++} lang={lang} />;
              if (/^Условия выкупа/i.test(t) && /<h3/.test(b.html)) return <VykupConditions key={i} b={b} n={n++} />;
              if (/^Запишитесь/i.test(t)) return <TradeCta key={i} b={b} />;
            }
            if (vykup) {
              const k = si++;
              const tiles = /class="tiles"/.test(b.html);
              if (k === 0 && tiles)
                return (
                  <Fragment key={i}>
                    <VykupBenefits b={b} n={n++} lang={lang} />
                    {/* калькулятор выгоды выкупа (правка SEO 29.12.2026) */}
                    <Calculator t={homeText(lang).calculator} classes={homeText(lang).fleet.classes} cars={fleet.map((c) => ({ ...c }))} buy />
                  </Fragment>
                );
              if (k === 1 && tiles && /<h3/.test(b.html)) return <VykupConditions key={i} b={b} n={n++} />;
              if (k === 3) return <Section key={i} b={b} n={n++} center />;
              if (k === 4) return <Section key={i} b={{ ...b, html: savingsHtml(b.html) }} n={n++} extra="vk-save" />;
              // «У нас доступны разные тарифы»: блок убран, тарифы уже есть в начале страницы
              if (/pill-row/.test(b.html)) return null;
            }
            if (isGift(b)) return <GiftCta key={i} b={b} lang={lang} />;
            // страницы классов, выкупа и ИП: блоки с тем же текстом, но крупнее и нагляднее
            if (classPage) {
              const t = b.title;
              if (/(^|\s)(Ваша выгода при выкупе|Your (savings|benefits))/i.test(t) && /class="tiles"/.test(b.html)) return <VykupBenefits key={i} b={b} n={n++} lang={lang} />;
              if (/^(Условия выкупа|Buy-?out (terms|conditions))/i.test(t) && /<h3/.test(b.html)) return <VykupConditions key={i} b={b} n={n++} />;
              if (/<table/.test(b.html)) {
                const place = !reqDone && !buyPage && !ipPage;
                if (place) reqDone = true;
                return (
                  <Fragment key={i}>
                    <PriceTable b={b} n={n++} lang={lang} />
                    {place && <Requirements req={homeText(lang).requirements} />}
                  </Fragment>
                );
              }
              if (/class="tiles"/.test(b.html) && /<a href="[^"]+">/.test(b.html) && /(Парк авто|Автопарк|fleet)/i.test(t)) return <FleetNotes key={i} b={b} n={n++} lang={lang} />;
              if (/pill-row/.test(b.html)) {
                const tariffs = tariffsOf(b.html, lang, CLASS_OF.find(([re]) => re.test(doc.path))?.[1]);
                return tariffs.length && !truckPage ? <TariffCards key={i} terms={{ title: b.title, tariffs, btn: b.btns?.[0] }} lang={lang} carousel /> : null;
              }
              if (/^(Отзывы|Reviews|Пікірлер|Пикирлер|Fikrlar)$/i.test(t)) return <Reviews key={i} lang={lang} t={homeText(lang).reviews} />;
              if (/(Почему с нами выгодно|Почему аренда с выкупом|Преимущества аренды (авто )?с выкупом|Преимущества грузового|Начни зарабатывать|Why (it pays|rent)|Benefits of|Advantages of)/i.test(t) && !/<table|class="qgrid"/.test(b.html))
                return <BenefitsView key={i} b={b} n={n++} lang={lang} cta={!/Почему с нами выгодно\?/.test(t)} />;
            }
            return <Section key={i} b={b} n={n++} />;
          })()))}
        {(classVideo || bizPage) && !vykup && steps}
        {/* в карточке каждой машины — дорога из 3 шагов (аренда) или 5 шагов (выкуп) и требования */}
        {isModel && !stepsDone && steps}
        {isModel && !reqDone && <Requirements req={homeText(lang).requirements} />}
        {((classVideo && !buyPage) || bizPage) && !reqDone && <Requirements req={homeText(lang).requirements} />}
        {(p.final || isModel) && <FinalCta lang={lang} />}
      </main>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />}
      {/* Schema.org: карточка машины (Car + цены), список машин класса, прокат с офисами в контактах */}
      {isModel && car && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: carLd(car, { name: doc.h1 || name, description: doc.description, path: doc.path, lang, mode: doc.mode }) }} />}
      {!isModel && (() => {
        const list = heroCars(doc).map((c) => fleet.find((f) => f.slug === c.slug)!).filter((f) => f && (buyPage ? f.buy : f.rent ?? f.buy)).map((f) => ({ car: f, name: f.name, href: (buyPage ? f.buy : f.rent ?? f.buy)! }));
        return list.length ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: carListLd(list, lang, doc.h1) }} /> : null;
      })()}
      {contact && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: businessLd(lang) }} />}
      <Footer lang={lang} />
      <StickyCta lang={lang} />
    </>
  );
}

/** Оформление блока из конструктора: обёртка с классом стиля */
function styled(b: Block, i: number, el: React.ReactNode) {
  if (!b.style || el === null || el === undefined || el === false) return el;
  return <div key={`st-${i}`} className={`blk-st blk-${b.style}`}>{el}</div>;
}

/** Видео из конструктора (YouTube / Rutube / VK Видео) */
function VideoBlock({ title, src, n }: { title: string; src: string; n: number }) {
  return (
    <section className={`section pg-sec blk-video ${n % 2 ? "alt" : ""}`} aria-label={title || undefined}>
      <div className="wrap">
        {title && <header className="section-head"><h2 className="display" data-split>{title}</h2></header>}
        <div className="blk-video-frame">
          <iframe src={src} title={title || "Видео"} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      </div>
    </section>
  );
}
