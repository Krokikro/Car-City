"use client";

import { useEffect } from "react";

// Скелетон-загрузка картинок (правка 29.11.2026): пока фото машины или статьи не пришло, на его месте
// переливается серая заглушка (стили — app/styles/v3.css, .ft-media/.art-cover/.art-more-img/.rimg).
// Как только картинка загрузилась (или не загрузилась), заглушку выключаем, чтобы анимация не крутилась впустую.
const SEL = ".ft-media, .art-cover, .art-more-img, .rimg";

export function SkeletonWatch() {
  useEffect(() => {
    const done = (img: Element | null) => img?.closest(SEL)?.setAttribute("data-loaded", "");
    const scan = () => document.querySelectorAll<HTMLImageElement>(`:is(${SEL}) img`).forEach((i) => { if (i.complete) done(i); });
    const on = (e: Event) => { if (e.target instanceof HTMLImageElement) done(e.target); };
    document.addEventListener("load", on, true);
    document.addEventListener("error", on, true);
    scan();
    // новые карточки (фильтр каталога, переходы по сайту) — проверяем и их
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; scan(); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { document.removeEventListener("load", on, true); document.removeEventListener("error", on, true); mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return null;
}
