import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// STATIC_EXPORT=1 — статическая копия для предпросмотра на GitHub Pages (scripts/build-pages.sh):
// без сервера, картинки без оптимизатора, сайт лежит в подпапке NEXT_PUBLIC_BASE_PATH.
const staticExport = process.env.STATIC_EXPORT === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

// номер сборки для адресов картинок и видео (?v=…), см. asset() в lib/i18n.ts
const buildId = (process.env.RAILWAY_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "").slice(0, 8) || Date.now().toString(36);

const config: NextConfig = {
  reactStrictMode: true,
  // кэш страниц — в памяти с ограничением (cache-handler.cjs), а не на диске: боты с мусорными адресами забивали диск сервера
  ...(staticExport ? {} : { cacheHandler: path.join(typeof __dirname !== "undefined" ? __dirname : process.cwd(), "cache-handler.cjs"), cacheMaxMemorySize: 0 }),
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  poweredByHeader: false,
  transpilePackages: ["@car-city/i18n"],
  basePath,
  ...(staticExport
    ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
    : {
        images: { formats: ["image/avif", "image/webp"] },
        async redirects() {
          // Kia K5 перешла из «Комфорт+» в «Комфорт»: старые адреса ведут на новые
          const k5 = [["klassyi-avtomobilej", "komfort-plyus"], ["vykup", "komfort-plyus"]];
          return ["", "/en", "/ky", "/kk", "/uz"].flatMap((l) => k5.map(([a, b]) => ({ source: `${l}/${a}/${b}/kia-k5`, destination: `${l}/${a}/komfort/kia-k5`, permanent: true })));
        },
        async headers() {
          // картинки и видео без хэша в имени: неделю из кэша, ещё месяц — фоновая проверка
          const media = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }];
          return [
            { source: "/:path*", headers: securityHeaders },
            // админка: не в поиск, не в кэш, не во фрейм чужого сайта
            { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "no-store" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
            ...["video", "cars", "cars-light", "cars-light-a", "pages", "news", "news-light", "team", "owners", "brand", "steps", "classes"].map((d) => ({ source: `/${d}/:file*`, headers: media })),
            // тот же файл с номером сборки (?v=…) не меняется никогда: новый выпуск даёт новый адрес — храним год (оптимизация 29.11.2026)
            ...["video", "cars", "cars-light", "cars-light-a", "pages", "news", "news-light", "team", "owners", "brand", "steps", "classes", "promo"].map((d) => ({ source: `/${d}/:file*`, has: [{ type: "query" as const, key: "v" }], headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] })),
          ];
        },
      }),
};

export default config;
