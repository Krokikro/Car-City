import { Header } from "@/components/Header";
import { HtmlLang } from "@/components/HtmlLang";
import { HeroVideo } from "@/components/home/HeroVideo";
import { Ticker } from "@/components/home/Ticker";
import { FleetGrid } from "@/components/home/FleetGrid";
import { TradeIn } from "@/components/home/TradeIn";
import { Benefits } from "@/components/home/Benefits";
import { Trust } from "@/components/home/Trust";
import { Promo } from "@/components/home/Promo";
import { Steps, Requirements } from "@/components/home/Steps";
import { Calculator } from "@/components/home/Calculator";
import { Media } from "@/components/home/Media";
import { WhyUs } from "@/components/home/WhyUs";
import { SeoText } from "@/components/home/SeoText";
import { Reviews } from "@/components/home/Reviews";
import { FaqHome } from "@/components/home/FaqHome";
import { FinalCta } from "@/components/home/FinalCta";
import { Footer } from "@/components/Footer";
import { StickyCta } from "@/components/StickyCta";
import type { Lang } from "@/lib/i18n";
import { ui } from "@/lib/ui";
import { homeText } from "@/lib/home-text";
import { fleet } from "@/lib/fleet";
import { businessLd } from "@/lib/schema-org";



export function HomePage({ lang = "ru" }: { lang?: Lang }) {
  const h = homeText(lang);
  return (
    <>
      <HtmlLang lang={lang} />
      <a className="skip" href="#main">{ui(lang).skip}</a>
      <Header />
      <main id="main" className="home">
        <HeroVideo t={h.hero} />
        <Ticker items={h.ticker} />
        <TradeIn t={h.tradeIn} lang={lang} />
        <FleetGrid t={h.fleet} lang={lang} cars={fleet.map((c) => ({ ...c }))} />
        <Steps steps={h.steps} />
        <Requirements req={h.requirements} />
        <Benefits t={h.benefits} />
        <Calculator t={h.calculator} classes={h.fleet.classes} cars={fleet.map((c) => ({ ...c }))} />
        <Trust lang={lang} t={h.trust} />
        <Promo t={h.promo} />
        <Media t={h.media} />
        <WhyUs t={h.whyUs} />
        <SeoText t={h.seo} />
        <Reviews lang={lang} t={h.reviews} />
        <FaqHome t={h.faq} />
        <FinalCta lang={lang} />
      </main>
      <Footer lang={lang} />
      <StickyCta lang={lang} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: businessLd(lang) }} />
    </>
  );
}
