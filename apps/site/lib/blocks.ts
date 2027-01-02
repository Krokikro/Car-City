// Разбор текста страницы с car-city.pro на блоки нового дизайна.
// Текст не меняется: меняется только то, каким компонентом он показан.
import { marked } from "./md";
import { fleet } from "./fleet";
import { toPath } from "./docs";
import { href as langHref, localizeHtml, type Lang } from "./i18n";

export interface Btn { label: string; href: string }
export interface Card { name: string; slug?: string; specs: [string, string][]; price?: string; btn?: Btn; img?: string }
export interface Fig { src: string; caption: string }
export interface Qa { q: string; a: string }

/** Оформление блока из конструктора в админке (правки 12.11.2026) */
export type BlockStyle = "accent" | "card" | "center" | "narrow" | "dark";
export const BLOCK_STYLES: Record<BlockStyle, string> = { accent: "Акцентный фон", card: "Карточка с рамкой", center: "Текст по центру", narrow: "Узкая колонка", dark: "Тёмная плашка" };

export type Block = (
  | { t: "section"; title: string; html: string; figs: Fig[]; btns: Btn[] }
  | { t: "faq"; title: string; items: Qa[] }
  | { t: "cards"; groups: { label?: string; cards: Card[] }[] }
  | { t: "calculator" }
  | { t: "trust" }
  // готовые блоки из конструктора: вставляются в текст страницы строкой-маркером
  | { t: "form" }
  | { t: "steps" }
  | { t: "reqs" }
  | { t: "reviews" }
  | { t: "video"; title: string; src: string }
) & { style?: BlockStyle };

/** Строка-настройка блока сразу под его заголовком: <!-- block hidden style=accent --> */
export const BLOCK_META = /^[ \t]*<!--\s*block\b([^>]*?)-->[ \t]*\n?/;
export function blockMeta(md: string): { hidden: boolean; style?: BlockStyle; rest: string } {
  const m = md.match(BLOCK_META);
  if (!m) return { hidden: false, rest: md };
  const st = m[1].match(/style=([a-z]+)/)?.[1] as BlockStyle | undefined;
  return { hidden: /\bhidden\b/.test(m[1]), style: st && st in BLOCK_STYLES ? st : undefined, rest: md.slice(m[0].length) };
}

/** Ссылка на YouTube/Rutube/VK Видео → адрес для встраивания */
export function embedSrc(url: string): string | null {
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const rt = u.match(/rutube\.ru\/(?:video|play\/embed)\/([\w]+)/);
  if (rt) return `https://rutube.ru/play/embed/${rt[1]}`;
  const vk = u.match(/vk(?:video)?\.(?:com|ru)\/video(-?\d+)_(\d+)/);
  if (vk) return `https://vk.com/video_ext.php?oid=${vk[1]}&id=${vk[2]}`;
  return null;
}

export interface Parsed {
  crumbs: string[];
  intro: { paras: string[]; specs: string[]; price?: string; btns: Btn[]; html: string; figs: Fig[] };
  blocks: Block[];
  final: boolean;
}

const DECOR = /\.svg|checkers|gift\.jpg|car_logo|calendar\.png|geely-e1\.png|\/conditions\/|tg1\.webp/i;
const MODEL_LINK = /^\/(vykup|klassyi-avtomobilej)\/[^/]+\/[^/]+$/i;

export function localHref(url: string) {
  if (!/^https?:\/\/(www\.)?car-city\.pro/.test(url)) return url;
  // файлы (pdf, картинки) остаются на старом домене, на страницы ведём внутри сайта
  if (/\.(pdf|docx?|xlsx?|webp|jpe?g|png|svg|gif|mp4)(\?|$)/i.test(url)) return url;
  const p = toPath(url);
  if (p === "/") return "/";
  // адрес страницы — строчными: заглавные отдают 301 (правка SEO 29.12: ссылки сразу на конечный адрес)
  const cut = p.search(/[?#]/);
  return cut < 0 ? p.toLowerCase() : p.slice(0, cut).toLowerCase() + p.slice(cut);
}

/** Кнопки без ссылки на старом сайте открывают форму заявки — у нас это блок #zayavka на той же странице */
function btnHref(label: string, url?: string, twin?: string) {
  if (url) return localHref(url);
  // «Перейти к выкупу», «Арендовать» → та же модель в другом формате (на всех языках сайта)
  if (twin && /выкуп|аренд|rent|buy|сатып|ижара|жалға|sotib|ijara/i.test(label)) return twin;
  return "#zayavka";
}

// картинки старого сайта, которые мы перегенерировали: старый адрес → своё сжатое фото
const REGEN: [RegExp, string][] = [
  [/themes\/img\/supports\/image-5\.webp/, "/team/zhitnikov-960.webp"],
  [/themes\/img\/supports\/image-6\.webp/, "/team/mironov-960.webp"],
  [/themes\/img\/about\/new\/about-intro\.webp/, "/pages/about-fleet-1920.webp"],
  [/themes\/img\/about\/new\/cars\.webp/, "/pages/about-advantages-1920.webp"],
  [/themes\/img\/about\/new\/why-vigoda\.webp/, "/pages/about-why-1920.webp"],
];

// фото со старого сайта (phpThumbOf-кэш, сейчас 404): машины парка → наши фото из /cars, остальное убираем (правка SEO 25.11)
const OLD_THUMB = /(?:https?:\/\/(?:www\.)?car-city\.pro)?\/assets\/components\/phpthumbof\/cache\/((?:[^()\s]|\([^()\s]*\))+?)\.[0-9a-f]{32}\.webp/i;
const thumbStem = (f: string) => f.replace(/\.[0-9a-f]{32}\.webp$/i, "").toLowerCase();
const OLD_CARS = new Map(fleet.filter((x) => x.img).map((x) => [thumbStem(x.img), `/cars/${x.slug}-640.webp`]));
function oldThumb(u: string) {
  const m = u.match(OLD_THUMB);
  return m ? OLD_CARS.get(m[1].toLowerCase()) ?? "" : u;
}

function prep(src: string) {
  let s = src.replace(/<!--[\s\S]*?-->/g, "").replace(/\r/g, "");
  s = s.replace(/!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (m, alt: string, u: string) => {
    if (!OLD_THUMB.test(u)) return m;
    const to = oldThumb(u);
    return to ? `![${alt}](${to})` : "";
  });
  s = s.replace(/https?:\/\/(?:www\.)?car-city\.pro\/[^)\s]+/g, (u) => { const r = REGEN.find(([re]) => re.test(u)); return r ? r[1] : u; });
  // фото машин каталога со старого сайта: у нас свои фото в карточках, старые не показываем
  s = s.replace(/^!\[car Image\]\([^)\n]*\)[ \t]*$/gim, "");
  let final = false;
  const fi = s.search(/^Дарим 1-ый день бесплатно!?/m);
  if (fi >= 0) {
    final = true;
    const head = s.slice(0, fi);
    const cut = Math.max(head.lastIndexOf("\n---"), head.lastIndexOf("![Gift]"));
    s = head.slice(0, cut >= 0 && fi - cut < 600 ? cut : fi);
  }
  s = s.replace(/^\|[^\n]*\|\s*\((?:пусто|empty|бош|бос|bo[ʻ‘']sh)\)\s*\|[ \t]*$\n?/gm, "");
  let crumbs: string[] = [];
  s = s.replace(/^BREADCRUMBS:\s*(.+)$/m, (_, c: string) => { crumbs = c.split(">").map((x) => x.trim()); return ""; });
  s = s.replace(/^# .+$/m, "");
  s = s.replace(/^\[КАЛЬКУЛЯТОР[^\]]*\]\s*$/gm, "[[calc]]");
  // на страницах классов калькулятор старого сайта узнаём по его картинке-календарю
  s = s.replace(/^!\[[^\]]*\]\([^)\s]*themes\/img\/calendar\.png\)[ \t]*$/gm, "[[calc]]");
  s = s.replace(/\[Кнопка:\s*([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, l: string, u: string) => `[[btn:${l.trim()}|${u}]]`);
  s = s.replace(/\[Кнопка:\s*([^\]]+)\]/g, (_, l: string) => `[[btn:${l.trim()}]]`);
  s = s.replace(/^\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)[ \t]*$/gm, (_, l: string, u: string) => `[[btn:${l.trim()}|${u}]]`);
  s = s.replace(/^\[([^\]\n[]+)\][ \t]*$/gm, (_, l: string) => `[[btn:${l.trim()}]]`);
  // несколько картинок в строке (иллюстрации без подписей) и отдельные картинки
  s = s.replace(/^(?:!\[[^\]]*\]\((?:[^()\s]|\([^()\s]*\))+\)[ \t]*)+$/gm, (line) =>
    [...line.matchAll(/!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g)].filter((m) => !DECOR.test(m[2])).map((m) => `[[img:${m[2]}|${m[1]}]]`).join("\n"),
  );
  // иконка + подпись в одной строке → пункт списка, фото + подпись → карточка
  s = s.replace(/^!\[[^\]]*\]\(((?:[^()\s]|\([^()\s]*\))+)\)[ \t]+(.+)$/gm, (m, u: string, cap: string) => (DECOR.test(u) ? `- ${cap}` : `[[fig:${u}|${cap}]]`));
  // ссылки на старый домен → относительные
  s = s.replace(/\]\((https?:\/\/(?:www\.)?car-city\.pro[^)]*)\)/g, (_, u: string) => `](${localHref(u)})`);
  return { s, crumbs, final };
}

function listClass(html: string) {
  return html.replace(/<ul>([\s\S]*?)<\/ul>/g, (m, inner: string) => {
    const items = inner.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    const short = items.every((i) => i.replace(/<[^>]+>/g, "").length <= 150);
    const cls = items.length >= 3 && items.length <= 12 && short ? "tiles" : "ticks";
    return `<ul class="${cls}">${inner}</ul>`;
  })
    // нумерованный список: короткие пункты — сетка карточек, длинные — карточки во всю ширину, номер слева (правка SEO 25.11)
    .replace(/<ol>([\s\S]*?)<\/ol>/g, (m, inner: string) => {
      const items = inner.match(/<li>[\s\S]*?<\/li>/g) ?? [];
      const long = items.some((i) => i.replace(/<[^>]+>/g, "").length > 110);
      return `<ol class="stepl${long ? " wide" : ""}">${inner}</ol>`;
    })
    // строка из одних ссылок (например, тарифы) → ряд «таблеток»
    .replace(/<p>((?:\s*<a href="[^"]*">[^<]+<\/a>\s*){2,})<\/p>/g, (_, g: string) => `<p class="pill-row">${g.replace(/<a /g, '<a class="pill" ')}</p>`)
    // три и больше пар «подзаголовок + короткий абзац» подряд → сетка карточек
    .replace(/(?:<h3[^>]*>[^<]*<\/h3>\s*<p>(?:(?!<\/p>)[\s\S]){0,400}<\/p>\s*){3,}/g, (g: string) =>
      `<div class="qgrid">${g.replace(/<h3([^>]*)>([^<]*)<\/h3>\s*(<p>[\s\S]*?<\/p>)/g, '<div class="qcard"><h3$1>$2</h3>$3</div>')}</div>`)
    // ячейка с двумя ценами (старая и со скидкой): большая — новая, под ней мелко зачёркнутая старая
    .replace(/<td>([^<]*₽[^<]*₽[^<]*)<\/td>/g, (m, cell: string) => {
      const nums = cell.split("₽").map((x) => x.replace(/[^\d]/g, "")).filter(Boolean).map(Number);
      if (nums.length !== 2) return m;
      const [now, old] = [Math.min(...nums), Math.max(...nums)];
      if (now === old) return m;
      const f = (n: number) => n.toLocaleString("ru-RU").replace(/\s/g, "\u00a0") + "\u00a0₽";
      return `<td class="td-price"><span class="pr-now">${f(now)}</span><s class="pr-old">${f(old)}</s></td>`;
    })
    .replace(/<table>/g, '<div class="tbl" data-reveal><table>')
    .replace(/<\/table>/g, "</table></div>");
}

function render(md: string, twin?: string) {
  const btns: Btn[] = [];
  const figs: Fig[] = [];
  let body = md
    .replace(/^\[\[btn:([^\]|]+)(?:\|([^\]]+))?\]\][ \t]*$/gm, (_, l: string, u?: string) => { btns.push({ label: l, href: btnHref(l, u, twin) }); return `@@BTN${btns.length - 1}@@`; })
    .replace(/\[\[btn:([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, l: string, u?: string) => { btns.push({ label: l, href: btnHref(l, u, twin) }); return `@@BTN${btns.length - 1}@@`; })
    .replace(/^\[\[fig:([^|\]]+)\|([^\]]*)\]\][ \t]*$/gm, (_, u: string, c: string) => { figs.push({ src: u, caption: c }); return ""; })
    .replace(/^\[\[img:([^|\]]+)\|([^\]]*)\]\][ \t]*$/gm, (_, u: string, c: string) => `@@IMG${encodeURIComponent(u)}|${encodeURIComponent(c)}@@`);
  let html = marked.parse(body, { async: false }) as string;
  html = listClass(html)
    .replace(/<p>((?:\s*@@BTN\d+@@\s*)+)<\/p>/g, (_, g: string) => `<p class="btn-row">${g}</p>`)
    .replace(/@@BTN(\d+)@@/g, (_, i: string) => {
      const b = btns[+i];
      const primary = b.href === "#zayavka" || /начать|забронир|получить|start|book|get|баста|брондо|броньда|алуу|алу|boshla|bron|olish/i.test(b.label);
      return `<a class="btn ${primary ? "btn-primary" : "btn-ghost"}" href="${b.href}">${b.label} <span class="arrow">→</span></a>`;
    })
    .replace(/<p>@@IMG([^|@]+)\|([^@]*)@@<\/p>/g, (_, u: string, c: string) => imgFig(decodeURIComponent(u), decodeURIComponent(c)))
    .replace(/@@IMG([^|@]+)\|([^@]*)@@/g, (_, u: string, c: string) => imgFig(decodeURIComponent(u), decodeURIComponent(c)));
  return { html, figs, btns };
}

function imgFig(src: string, alt: string) {
  return `<figure class="rimg" data-reveal><img src="${src}" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('noimg')"/></figure>`;
}

function card(title: string, body: string): Card | null {
  const btn = body.match(/\[\[btn:([^\]|]+)\|([^\]]+)\]\]/);
  const href = btn ? localHref(btn[2]) : undefined;
  if (!btn || !href || !MODEL_LINK.test(href)) return null;
  // раздел с таблицей — это условия, а не карточка каталога
  if (/^\|/m.test(body)) return null;
  const price = body.match(/^([^\n\d]{0,14}\d[\d\s]*\s?₽[^\n]{0,30})$/m)?.[1];
  const specs = [...body.matchAll(/^(\p{Lu}[^:\n]{2,40}):\s*(.+)$/gmu)].map((m) => [m[1], m[2]] as [string, string]);
  const img = body.match(/\[\[img:([^|\]]+)/)?.[1];
  const f = fleet.find((x) => [x.rent, x.buy].some((p) => p?.toLowerCase() === href.toLowerCase()));
  return { name: title, slug: f?.slug ?? href.split("/").pop()!.toLowerCase(), specs, price, btn: { label: btn[1], href }, img };
}

export function parseDoc(src: string, opts: { twin?: string; model?: boolean; lang?: Lang } = {}): Parsed {
  const { s, crumbs, final } = prep(src);
  const chunks = s.split(/^## /m);
  const introMd = chunks.shift() ?? "";
  const blocks: Block[] = [];
  let label: string | undefined;

  // вступление: у страниц моделей это характеристики, цена и кнопки
  const intro = (() => {
    const lines = introMd.split("\n").map((l) => l.trim()).filter(Boolean);
    const tail = lines.length && /^### /.test(lines[lines.length - 1]) ? lines.pop()!.slice(4) : undefined;
    if (tail) label = tail;
    const btns: Btn[] = [];
    const specs: string[] = [];
    const paras: string[] = [];
    let price: string | undefined;
    const rest: string[] = [];
    for (const l of lines) {
      const b = l.match(/^\[\[btn:([^\]|]+)(?:\|([^\]]+))?\]\]$/);
      if (b) { btns.push({ label: b[1], href: btnHref(b[1], b[2], opts.twin) }); continue; }
      if (opts.model && l.length < 64 && /\d[\d\s]*\s?₽/.test(l) && !l.startsWith("|")) { price = l.replace(/\*\*/g, ""); continue; }
      if (opts.model && l.length < 64 && !/^[#\-[|]/.test(l)) { specs.push(l); continue; }
      rest.push(l);
    }
    const r = render(rest.join("\n\n").replace(/\n\n(?=\|)/g, "\n").replace(/\n\n(?=- )/g, "\n"), opts.twin);
    for (const l of rest) if (!/^[#\-[|@]/.test(l) && !l.startsWith("[[")) paras.push(l);
    return { paras, specs, price, btns, html: r.html, figs: r.figs };
  })();

  const pushSection = (title: string, md: string) => {
    if (/\[\[calc\]\]/.test(md)) { blocks.push({ t: "calculator" }); return; }
    // готовые блоки из конструктора
    const mk = md.trim();
    if (/^\[\[form\]\]$/.test(mk)) { blocks.push({ t: "form" }); return; }
    if (/^\[\[steps\]\]$/.test(mk)) { blocks.push({ t: "steps" }); return; }
    if (/^\[\[reqs\]\]$/.test(mk)) { blocks.push({ t: "reqs" }); return; }
    if (/^\[\[reviews\]\]$/.test(mk)) { blocks.push({ t: "reviews" }); return; }
    if (/^\[\[trust\]\]$/.test(mk)) { blocks.push({ t: "trust" }); return; }
    const vid = mk.match(/^\[\[video:([^\]]+)\]\]$/);
    if (vid) { const src = embedSrc(vid[1]); if (src) blocks.push({ t: "video", title, src }); return; }
    if (/^(Нам доверяют|They trust us|Бизге ишен|Бізге сен|Bizga ishon)/i.test(title)) { blocks.push({ t: "trust" }); return; }
    const qs = md.split(/^### /m);
    if (/вопрос|question|суроо|сұрақ|savol/i.test(title) && qs.length > 2) {
      const lead = qs.shift()!;
      const items = qs.map((q) => { const [h, ...a] = q.split("\n"); return { q: h.trim(), a: render(a.join("\n"), opts.twin).html }; });
      if (lead.trim()) blocks.push({ t: "section", title, ...render(lead, opts.twin) });
      blocks.push({ t: "faq", title: lead.trim() ? "" : title, items });
      return;
    }
    const r = render(md, opts.twin);
    blocks.push({ t: "section", title, ...r });
  };

  for (const ch of chunks) {
    const nl = ch.indexOf("\n");
    const title = (nl < 0 ? ch : ch.slice(0, nl)).trim();
    // настройки блока из конструктора: скрыт / оформление
    const meta = blockMeta(nl < 0 ? "" : ch.slice(nl + 1));
    if (meta.hidden) continue;
    const from = blocks.length;
    const styleNew = () => { if (meta.style) for (let k = from; k < blocks.length; k++) blocks[k].style = meta.style; };
    let body = meta.rest;
    // карточка каталога заканчивается на «---» или на следующем подзаголовке
    const end = body.search(/^(---|### )/m);
    const head = end >= 0 ? body.slice(0, end) : body;
    const c = opts.model ? null : card(title, head);
    if (c) {
      const last = blocks[blocks.length - 1];
      const grp = { label, cards: [c] };
      if (last?.t === "cards") {
        if (label) last.groups.push(grp); else last.groups[last.groups.length - 1].cards.push(c);
      } else blocks.push({ t: "cards", groups: [grp] });
      label = undefined;
      body = end >= 0 ? body.slice(end) : "";
      // хвост после карточек: «### Комфорт+» перед следующей карточкой — ярлык группы, остальное — обычные разделы
      const m = body.replace(/^---\s*$/m, "").trim();
      if (!m) { styleNew(); continue; }
      const subs = m.split(/^### /m).filter((x) => x.trim());
      const lastSub = subs[subs.length - 1];
      if (lastSub && !lastSub.trim().includes("\n")) { label = lastSub.trim(); subs.pop(); }
      for (const sub of subs) {
        const i = sub.indexOf("\n");
        pushSection(sub.slice(0, i < 0 ? undefined : i).trim(), i < 0 ? "" : sub.slice(i + 1));
      }
      styleNew();
      continue;
    }
    pushSection(title, body);
    styleNew();
  }
  return localize({ crumbs, intro, blocks, final }, opts.lang ?? "ru");
}

/** Внутренние ссылки → с префиксом хостинга и языка */
function localize(p: Parsed, lang: Lang): Parsed {
  const b = (x: Btn) => ({ ...x, href: langHref(x.href, lang) });
  p.intro.btns = p.intro.btns.map(b);
  p.intro.html = localizeHtml(p.intro.html, lang);
  for (const blk of p.blocks) {
    if (blk.t === "section") { blk.html = localizeHtml(blk.html, lang); blk.btns = blk.btns.map(b); }
    if (blk.t === "faq") blk.items = blk.items.map((q) => ({ ...q, a: localizeHtml(q.a, lang) }));
    if (blk.t === "cards") for (const g of blk.groups) g.cards = g.cards.map((c) => ({ ...c, btn: c.btn && b(c.btn) }));
  }
  return p;
}

export interface Review { name: string; date: string; source: string; url?: string; text: string }

export function parseReviews(md: string): Review[] {
  const out: Review[] = [];
  const re = /\*\*([^*]+)\*\*\s*\n+([^\n]*?)\s+на\s+\[([^\]]+)\]\(([^)]*)\)\s*\n+([\s\S]*?)(?=\n!\[|\n---|\n## |$)/g;
  for (const m of md.matchAll(re)) out.push({ name: m[1].trim(), date: m[2].trim(), source: m[3].trim(), url: m[4], text: m[5].trim() });
  return out;
}
