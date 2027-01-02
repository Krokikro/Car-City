// Кэш страниц Next.js в памяти с ограничением по числу записей (правка 08.12.2026).
// Стандартный кэш пишет каждую запрошенную страницу на диск (.next/server/route-cache) — включая мусорные адреса,
// которые перебирают боты (/wp-config.php, /.env, /login…). За 9 дней там набралось 2,2 ГБ и закончилось место на сервере.
// Здесь — LRU в памяти: не больше MAX страниц, самые давно запрошенные вытесняются. После перезапуска кэш пустой — страницы
// просто соберутся заново при первом заходе.
const MAX = Number(process.env.PAGE_CACHE_MAX) || 800;
const cache = new Map();

module.exports = class CacheHandler {
  constructor(options) {
    this.options = options;
  }

  async get(key) {
    const v = cache.get(key);
    if (!v) return null;
    // недавно запрошенное — в конец очереди
    cache.delete(key);
    cache.set(key, v);
    return v;
  }

  async set(key, data, ctx) {
    cache.delete(key);
    cache.set(key, { value: data, lastModified: Date.now(), tags: (ctx && ctx.tags) || [] });
    while (cache.size > MAX) cache.delete(cache.keys().next().value);
  }

  async revalidateTag(tags) {
    tags = [tags].flat();
    for (const [key, value] of cache) {
      if (value.tags.some((tag) => tags.includes(tag))) cache.delete(key);
    }
  }

  resetRequestCache() {}
};
