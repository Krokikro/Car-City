import { asset, href, type Lang } from "@/lib/i18n";
import type { HomeText } from "@/lib/home-text";
import { carImages } from "@/lib/car-images";

// Рекламная плашка «Новое такси под выкуп / Trade-in» между бегущей лентой и автопарком (правка 29.12.2026, макет «Frame 54550»).
// Две кнопки (30.12.2026): «Подробнее» → страница трейд-ина /trade-in, «Посмотреть наличие» → каталог выкупа.
// Тексты, ссылки и машины правятся в админке: Тексты → Главная → «Плашка «Trade-in»». Пустая ссылка — плашки нет.
// Плашка всегда тёмная (как на макете), в светлой теме тоже: её правила исключены из генератора светлой темы.

function Car({ slug, side }: { slug: string; side: "from" | "to" }) {
  if (!carImages[slug]) return null;
  return (
    <picture className={`tib-car tib-${side}`}>
      <source type="image/avif" srcSet={asset(`/cars/${slug}-640.avif`)} />
      <img src={asset(`/cars/${slug}-640.webp`)} alt="" width={640} height={478} loading="lazy" decoding="async" />
    </picture>
  );
}

export function TradeIn({ t, lang }: { t: HomeText["tradeIn"]; lang: Lang }) {
  if (!t?.href?.trim() || !t.title?.trim()) return null;
  return (
    <section className="tib-sec" aria-label={t.title}>
      <div className="wrap">
        <div className="tib">
          <div className="tib-text">
            {t.badge?.trim() && <span className="tib-badge">{t.badge}</span>}
            <p className="tib-title">{t.title}</p>
            {t.sub?.trim() && <p className="tib-sub">{t.sub}</p>}
          </div>
          <div className="tib-cta">
            <a className="btn btn-primary btn-sm tib-btn" href={href(t.href.trim(), lang)}>{t.button}</a>
            {t.button2?.trim() && t.href2?.trim() && <a className="btn btn-ghost btn-sm tib-btn tib-btn2" href={href(t.href2.trim(), lang)}>{t.button2}</a>}
          </div>
          <div className="tib-cars" aria-hidden="true">
            <Car slug={t.from} side="from" />
            <span className="tib-swap">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 8.5A8.5 8.5 0 0 0 5.2 6.3L4 7.6" /><path d="M4 3.5v4.1h4.1" />
                <path d="M4 15.5a8.5 8.5 0 0 0 14.8 2.2l1.2-1.3" /><path d="M20 20.5v-4.1h-4.1" />
              </svg>
            </span>
            <Car slug={t.to} side="to" />
          </div>
        </div>
      </div>
    </section>
  );
}
