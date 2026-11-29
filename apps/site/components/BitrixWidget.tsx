"use client";

import { useEffect } from "react";

// Виджет Битрикс24 (открытые линии: чат на сайте, WhatsApp, Telegram) вместо нашего чата — правка 19.11.2026.
// Код из Битрикса: CRM → Сайт → Виджет. Внешний вид подогнан под сайт в app/styles/b24.css.
const LOADER = "https://cdn-ru.bitrix24.ru/b25805130/crm/site_button/loader_4_ezbmsv.js";

export function BitrixWidget() {
  // Загрузчик Битрикса весит больше мегабайта: подключаем его не сразу, а после загрузки страницы —
  // по первому действию человека (прокрутка, касание, мышь, клавиатура) или через 5 секунд простоя (оптимизация 29.11.2026)
  useEffect(() => {
    if (document.querySelector(`script[data-b24-loader]`)) return;
    const EV = ["scroll", "pointerdown", "pointermove", "touchstart", "keydown"] as const;
    let done = false, timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => {
      if (done) return;
      done = true;
      clear();
      const s = document.createElement("script");
      s.async = true;
      s.src = `${LOADER}?${(Date.now() / 60000) | 0}`;
      s.dataset.b24Loader = "1";
      document.body.appendChild(s);
    };
    const clear = () => { EV.forEach((e) => removeEventListener(e, load)); removeEventListener("load", arm); if (timer) clearTimeout(timer); };
    const arm = () => {
      EV.forEach((e) => addEventListener(e, load, { once: true, passive: true }));
      timer = setTimeout(load, 5000);
    };
    if (document.readyState === "complete") arm(); else addEventListener("load", arm, { once: true });
    return clear;
  }, []);
  return null;
}
