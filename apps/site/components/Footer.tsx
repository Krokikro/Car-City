import { company, offices } from "@/lib/content";
import { href, type Lang } from "@/lib/i18n";
import { ui } from "@/lib/ui";
import { Logo } from "./Logo";
import { SocialRow } from "./SocialIcons";
import { footerLd } from "@/lib/schema-org";
import { place, legal } from "@/lib/ui-terms";

export function Footer({ lang = "ru" }: { lang?: Lang }) {
  const t = ui(lang);
  const f = t.footer;
  const cols = [
    { title: f.rent, links: [[t.cls.ekonom, "/ekonom"], [t.cls.komfort, "/komfort"], [t.cls.komfortplus, "/komfortplus"], [t.cls.biznes, "/klassyi-avtomobilej/biznes"], [t.cls.gruzovoy, "/gruzovoy"], [f.rentIp, "/arenda-taksi-ip"]] },
    { title: f.buy, links: [[f.rto, "/vykup"], [f.buyEkonom, "/vykup/ekonom"], [f.buyKomfort, "/vykup/komfort"], [f.buyKomfortPlus, "/vykup/komfort-plyus"], [f.tradeIn, "/trade-in"]] },
    { title: f.company, links: [[t.nav.usloviya, "/usloviya"], [t.nav.onas, "/o-nas"], [t.nav.reviews, "/reviews"], [f.club, "/klub"], [t.nav.news, "/novosti"], [t.nav.contact, "/contact"]] },
  ];
  return (
    <footer className="site-footer">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: footerLd(cols.flatMap((c) => c.links as [string, string][]), lang) }} />
      <div className="wrap footer-top">
        <div className="footer-brand">
          <Logo size={56} />
          <p className="muted">{f.group}.<br />{legal(lang, company.legalName)}</p>
          {/* реквизиты юрлица — каждое поле правится в админке (Тексты сайта → Контакты) */}
          {(company.inn || company.ogrn || company.legalAddress) && (
            <p className="muted footer-req">
              {company.inn && <>{lang === "en" || lang === "uz" ? "INN" : "ИНН"}: {company.inn}<br /></>}
              {company.ogrn && <>{lang === "en" || lang === "uz" ? "OGRN" : "ОГРН"}: {company.ogrn}<br /></>}
              {company.legalAddress}
            </p>
          )}
          <div className="footer-phones">
            <a href={`tel:${company.phones[0].replace(/[^\d+]/g, "")}`} className="mono-num">{company.phones[0]}</a>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </div>
          <SocialRow size={44} className="footer-soc" />
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title} className="footer-col">
            <p className="mono">{c.title}</p>
            {c.links.map(([l, h]) => <a key={h} href={href(h, lang)}>{l}</a>)}
          </nav>
        ))}
        <div className="footer-col footer-offices">
          <p className="mono">{f.offices}</p>
          {offices.map((o) => (
            <p key={o.name}><span>{f.metro} {place(lang, o.metro)}</span><br /><span className="muted small">{place(lang, o.address)}, {place(lang, o.hours)}{o.days ? ` ${place(lang, o.days)}` : ""}</span></p>
          ))}
        </div>
      </div>
      <div className="footer-giant" aria-hidden="true">
        <span>CAR CITY</span>
      </div>
      <div className="wrap footer-bottom">
        <span className="muted small">© {new Date().getFullYear()} {legal(lang, company.legalName)}</span>
        <a href={company.privacyUrl} className="muted small">{f.privacy}</a>
        <a href={href("/sitemap", lang)} className="muted small">{f.sitemap}</a>
      </div>
      <div className="checker-strip" aria-hidden="true" />
    </footer>
  );
}
