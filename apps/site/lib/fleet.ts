// 10.12.2026: добавлен Geely Coolray (комфорт, только выкуп; две комплектации — Comfort 2023 и Flagship 2022, см. lib/trims.ts).
// 17.11.2026: Jac J7 выведен из парка; добавлены Chery Arrizo 8 (аренда и выкуп), Jetour X70 Plus и Geely Preface (только выкуп), цены выкупа — как у Jetour Dashing.
// Автопарк с главной car-city.pro: порядок, цены «от … ₽/сутки», ссылки и фото — как на сайте (2026-10-05).
// rent/buy — исходные адреса страниц, сохраняем их один в один ради SEO.
import type { CarClass } from "./content";

export interface FleetCar {
  slug: string;
  name: string;
  cls: CarClass;
  price: number;
  engine?: string;
  gearbox?: string;
  rent?: string;
  buy?: string;
  /** файл в car-city.pro/assets/components/phpthumbof/cache/ */
  img: string;
  badge?: string;
  /** цена выкупа за сутки (график на 3 года): «от … ₽» на странице выкупа модели */
  buyPrice?: number;
  /** старая цена выкупа за сутки (зачёркнутая) */
  buyOld?: number;
  /** старая цена за сутки (зачёркнутая рядом с ценой «от») */
  old?: number;
  /** скидка, %: ярлык в каталоге. Если задана старая цена — «−10%», иначе «до −22%» (скидка на отдельные графики) */
  off?: number;
  /** место на главной среди «популярных» (1, 2, 3…). Нет — на главной не показывается, только в полном списке. */
  featured?: number;
  /** скидка на выкуп, % (для плашки «до −N%») — из таблицы цен */
  buyOff?: number;
  /** формат показа скидки на аренду и выкуп — из таблицы цен в админке */
  rentDisp?: import("./prices").Disp;
  buyDisp?: import("./prices").Disp;
}

// prettier-ignore
export const fleet: FleetCar[] = [
  {"slug": "moskvich-3", "name": "Москвич 3", "cls": "komfort", "price": 2000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/moskvich-3", "buy": "/vykup/komfort/moskvich-3", "img": "galery_1.4ed97933a441f71d34ec658ae61c46d2.webP", "badge": "Супер-скидка"},
  {"slug": "belgee-x50", "name": "Belgee X50", "cls": "komfort", "price": 2700, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/Belgee-X50", "buy": "/vykup/komfort/Belgee-X50", "img": "1779871454282-019e689a-8084-712a-9a88-52e0a0f26c2a.2011a68be1cf41027f5dfe4808290820.webP", "off": 7},
  {"slug": "geely-emgrand", "name": "Geely Emgrand", "cls": "komfort", "price": 2000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/geely-emgrand", "buy": "/vykup/komfort/geely-emgrand", "img": "galery_1.f283fd76e86f617377a25dac7d55d9e6.webP", "off": 22},
  {"slug": "chery-tiggo-4-pro", "name": "Chery Tiggo 4 Pro", "cls": "komfort", "price": 2000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/chery-tiggo-4-pro", "buy": "/vykup/komfort/chery-tiggo-4-pro", "img": "galery_1.1f10554a7a159c40bc2095e910274595.webP", "off": 22},
  {"slug": "omoda-s-5", "name": "Omoda S5", "cls": "komfort", "price": 2000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/omoda-s-5", "buy": "/vykup/komfort/omoda-s-5", "img": "galery_1.470d58934fe7dcc7c1ce0bec385f13c6.webP", "off": 22},
  {"slug": "chery-tiggo-4", "name": "Chery Tiggo 4", "cls": "komfort", "price": 2000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/chery-tiggo-4", "buy": "/vykup/komfort/chery-tiggo-4", "img": "galery_1.0b7e9ad0e27884dfbfe2415a8cae4c43.webP", "off": 29},
  {"slug": "geely-coolray", "name": "Geely Coolray", "cls": "komfort", "price": 2311, "engine": "1,5 л Turbo", "gearbox": "Робот", "buy": "/vykup/komfort/geely-coolray", "img": "geely-coolray-640.webp"},
  {"slug": "exeed-lx-2023", "name": "Exeed LX 2023", "cls": "komfort-plus", "price": 3000, "engine": "1,5 л", "gearbox": "Вариатор", "rent": "/klassyi-avtomobilej/komfort-plyus/exeed-lx-2023", "buy": "/vykup/komfort-plyus/exeed-lx-2023", "img": "exeed-lx1.d8b2e6a8fec082c2f3f75da8a3eeb859.webP", "badge": "Супер-скидка"},
  {"slug": "chery-arrizo-8", "name": "Chery Arrizo 8", "cls": "komfort-plus", "price": 2600, "engine": "1,6 л Turbo", "gearbox": "Робот", "rent": "/klassyi-avtomobilej/komfort-plyus/chery-arrizo-8", "buy": "/vykup/komfort-plyus/chery-arrizo-8", "img": "chery-arrizo-8-640.webp"},
  {"slug": "haval-f7", "name": "Haval F7", "cls": "komfort-plus", "price": 3000, "engine": "1,6 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort-plyus/haval-f7", "buy": "/vykup/komfort-plyus/haval-f7", "img": "havalf7.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "chery-tiggo-7-pro-max", "name": "Chery Tiggo 7 PRO Max", "cls": "komfort-plus", "price": 3000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort-plyus/chery-tiggo-7-pro-max", "buy": "/vykup/komfort-plyus/chery-tiggo-7-pro-max", "img": "7-pro-max.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "hyundai-sonata", "name": "Hyundai Sonata", "cls": "komfort-plus", "price": 2800, "engine": "2 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort-plyus/hyundai-sonata", "buy": "/vykup/komfort-plyus/hyundai-sonata", "img": "sonata.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "kia-k5", "name": "Kia K5", "cls": "komfort", "price": 2800, "engine": "2 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort/kia-k5", "buy": "/vykup/komfort/kia-k5", "img": "kiak5-1.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "geely-atlas-pro", "name": "Geely Atlas PRO", "cls": "komfort-plus", "price": 3000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort-plyus/geely-atlas-pro", "buy": "/vykup/komfort-plyus/geely-atlas-pro", "img": "atlas-sajt.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "chery-tiggo-7-pro", "name": "Chery Tiggo 7 PRO", "cls": "komfort-plus", "price": 3000, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/komfort-plyus/chery-tiggo-7-pro", "buy": "/vykup/komfort-plyus/chery-tiggo-7-pro", "img": "chery-tiggo-7-pro-sajt-%281%29.d8b2e6a8fec082c2f3f75da8a3eeb859.webP"},
  {"slug": "tenet-t7", "name": "Tenet T7", "cls": "komfort-plus", "price": 3777, "engine": "1,6 л Turbo", "gearbox": "Робот", "buy": "/vykup/komfort-plyus/Tenet-T7", "img": "Tenet-T7-%281%29.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "jetour-dashing", "name": "Jetour Dashing", "cls": "komfort-plus", "price": 3878, "engine": "1,5 л Turbo", "gearbox": "Робот", "buy": "/vykup/komfort-plyus/Jetour-Dashing", "img": "zhyoltyij-yandeks-Go-SUV-taksi-na-prozrachnom-fone.png"},
  {"slug": "jetour-x70-plus", "name": "Jetour X70 Plus", "cls": "komfort-plus", "price": 3878, "engine": "1,6 л Turbo", "gearbox": "Робот", "buy": "/vykup/komfort-plyus/jetour-x70-plus", "img": "jetour-x70-plus-640.webp"},
  {"slug": "geely-preface", "name": "Geely Preface", "cls": "komfort-plus", "price": 3878, "engine": "2,0 л Turbo", "gearbox": "Автомат", "buy": "/vykup/komfort-plyus/geely-preface", "img": "geely-preface-640.webp"},
  {"slug": "belgee-x70", "name": "Belgee X70", "cls": "komfort-plus", "price": 3777, "engine": "1,5 л", "gearbox": "Автомат", "buy": "/vykup/komfort-plyus/belgee-x70", "img": "1773818581267-019cffd2-98cf-7220-a03e-da28953b638d.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "volkswagen-polo-1.6", "name": "Volkswagen Polo", "cls": "ekonom", "price": 1900, "engine": "1,6 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/ekonom/volkswagen-polo-1.6", "buy": "/vykup/ekonom/volkswagen-polo-1.6", "img": "volkswagen-polo-1.6-min-1-.b595af2fc264eb695187af35ed92f08a.webP", "old": 2100, "off": 10},
  {"slug": "kia-rio-1.4", "name": "Kia Rio X-Line", "cls": "ekonom", "price": 1900, "engine": "1,4 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/ekonom/kia-rio-1.4", "buy": "/vykup/ekonom/kia-rio-1.4", "img": "kia-rio-x-line.35a929b65d3c68686e9bf508d3b31825.webP", "old": 2100, "off": 10},
  {"slug": "kia-rio-1.6", "name": "Kia Rio", "cls": "ekonom", "price": 1900, "engine": "1,6 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/ekonom/kia-rio-1.6", "buy": "/vykup/ekonom/kia-rio-1.6", "img": "kia-rio-1.6-new.35a929b65d3c68686e9bf508d3b31825.webP", "old": 2100, "off": 10},
  {"slug": "skoda-rapid-1.6", "name": "Skoda Rapid", "cls": "ekonom", "price": 1800, "engine": "1,6 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/ekonom/skoda-rapid-1.6", "buy": "/vykup/ekonom/skoda-rapid-1.6", "img": "skoda-rapid-1.b595af2fc264eb695187af35ed92f08a.webP"},
  {"slug": "hongqi-h5", "name": "Hongqi H5", "cls": "biznes", "price": 4500, "engine": "2 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/biznes/hongqi-h5", "buy": "/vykup/biznes/Hongqi-H5", "img": "ChatGPT-Image-20-avg.-2026-g.%2C-12-20-40.98aa3db669bf25f45cb463d62fb8c53c.webP"},
  {"slug": "voyah-dream", "name": "Voyah Dream", "cls": "biznes", "price": 10500, "engine": "1,5 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/biznes/voyah-dream", "buy": "/vykup/biznes/Voyah-Dream", "img": "ChatGPT-Image-19-avg.-2026-g.%2C-16-41-33.98aa3db669bf25f45cb463d62fb8c53c.webP"},
  {"slug": "gac-m8", "name": "GAC M8", "cls": "biznes", "price": 7000, "engine": "2 л", "gearbox": "Автомат", "rent": "/klassyi-avtomobilej/biznes/gac-m8", "buy": "/vykup/biznes/Gac-M8", "img": "ChatGPT-Image-19-avg.-2026-g.%2C-16-43-56.98aa3db669bf25f45cb463d62fb8c53c.webP"},
  {"slug": "sollers-atlant-19-td", "name": "Sollers Atlant 1.9 TD", "cls": "gruzovoy", "price": 3375, "engine": "1,9 л дизель", "gearbox": "Механика", "rent": "/klassyi-avtomobilej/gruzovoy/sollers-atlant-19-td", "buy": "/vykup/gruzovoy/sollers-atlant-19-td", "img": "sollersatlant19td-%284%29.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "sollers-atlant-l3h2-2-7d", "name": "Sollers Atlant L3H2 2.7D", "cls": "gruzovoy", "price": 4000, "engine": "2,7 л дизель", "gearbox": "Механика", "rent": "/klassyi-avtomobilej/gruzovoy/sollers-atlant-l3h2-2-7d", "buy": "/vykup/gruzovoy/sollers-atlant-l3h2-2-7d", "img": "ChatGPT-Image-2-sent.-2026-g.%2C-16-17-36.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "sollers-argo", "name": "Sollers Argo", "cls": "gruzovoy", "price": 3150, "engine": "2,0 л дизель", "gearbox": "Механика", "rent": "/klassyi-avtomobilej/gruzovoy/sollers-argo", "buy": "/vykup/gruzovoy/sollers-argo", "img": "sollersargo1-%281%29.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "lada-largus", "name": "Lada Largus", "cls": "gruzovoy", "price": 2000, "engine": "1,6 л", "gearbox": "Механика", "rent": "/klassyi-avtomobilej/gruzovoy/lada-largus", "buy": "/vykup/gruzovoy/lada-largus", "img": "Lad5a-Largus1.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "sollers-atlant-sf4-l4", "name": "Sollers SF4 L4", "cls": "gruzovoy", "price": 5500, "engine": "2,7 л дизель", "gearbox": "Механика", "rent": "/klassyi-avtomobilej/gruzovoy/Sollers-Atlant-SF4-L4", "buy": "/vykup/gruzovoy/Sollers-Atlant-SF4-L4", "img": "ChatGPT-Image-12-avg.-2026-g.-12-35-04.2011a68be1cf41027f5dfe4808290820.webP"},
  {"slug": "lada-granta", "name": "Lada Granta", "cls": "dostavka", "price": 1808, "engine": "1,6 л", "gearbox": "Механика", "rent": "/vykup/dostavka/lada-granta", "buy": "/vykup/dostavka/lada-granta", "img": "ChatGPT-Image-11-avg.-2026-g.%2C-16-33-51.98aa3db669bf25f45cb463d62fb8c53c.webP"},
];

export const fleetClasses: { id: CarClass; name: string }[] = [
  { id: "ekonom", name: "эконом" },
  { id: "komfort", name: "комфорт" },
  { id: "komfort-plus", name: "комфорт+" },
  { id: "biznes", name: "бизнес" },
  { id: "gruzovoy", name: "грузовой" },
  { id: "dostavka", name: "доставка" },
];

/** Популярные модели на главной: по две из каждого класса (в «Доставке» одна машина) */
export const POPULAR = [
  "volkswagen-polo-1.6", "kia-rio-1.6",
  "moskvich-3", "chery-tiggo-4-pro",
  "haval-f7", "hyundai-sonata",
  "hongqi-h5", "voyah-dream",
  "sollers-atlant-19-td", "lada-largus",
  "lada-granta",
];

// Цены выкупа в сутки — из шапок страниц /vykup/... старого сайта (минимальный платёж по графику на 3 года)
const BUY: Record<string, number> = {"geely-coolray": 2511, "moskvich-3": 2000, "belgee-x50": 2612, "geely-emgrand": 2290, "chery-tiggo-4-pro": 1850, "omoda-s-5": 2342, "chery-tiggo-4": 2000, "exeed-lx-2023": 2836, "chery-arrizo-8": 3878, "haval-f7": 2836, "chery-tiggo-7-pro-max": 2712, "hyundai-sonata": 3200, "kia-k5": 3420, "geely-atlas-pro": 2900, "chery-tiggo-7-pro": 2311, "volkswagen-polo-1.6": 2071, "kia-rio-1.4": 1889, "kia-rio-1.6": 2089, "skoda-rapid-1.6": 2047, "hongqi-h5": 5260, "voyah-dream": 9041, "gac-m8": 7635, "sollers-atlant-19-td": 2813, "sollers-atlant-l3h2-2-7d": 4018, "sollers-argo": 3501, "lada-largus": 2491, "sollers-atlant-sf4-l4": 4721, "lada-granta": 1808, "tenet-t7": 3777, "belgee-x70": 3300, "jetour-dashing": 3476, "jetour-x70-plus": 4320, "geely-preface": 3978};
// У машин со скидкой на аренду старая цена выкупа считается с тем же процентом, округление до 10 ₽
fleet.forEach((c) => {
  const b = BUY[c.slug];
  if (b) c.buyPrice = b;
  if (b && c.old && c.off) c.buyOld = Math.round(b / (1 - c.off / 100) / 10) * 10;
});

// Начальный порядок «популярных» на главной; в админке место на главной задаётся у каждой машины
POPULAR.forEach((slug, i) => { const c = fleet.find((f) => f.slug === slug); if (c) c.featured = i + 1; });

/** Машины для первого экрана каталога на главной в заданном порядке */
export function popularOf(list: FleetCar[]): FleetCar[] {
  const picked = list.filter((c) => (c.featured ?? 0) > 0).sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
  return picked.length ? picked : POPULAR.map((s) => list.find((c) => c.slug === s)).filter((c): c is FleetCar => !!c);
}

/** Ярлык скидки на плитке: своя плашка, иначе процент */
export function saleLabel(c: FleetCar): string | undefined {
  if (c.badge) return c.badge;
  if (c.off && c.off > 0) return c.old ? `−${c.off}%` : `до −${c.off}%`;
  return undefined;
}
