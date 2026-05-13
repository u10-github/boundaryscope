export async function getCached(key: string) {
  const cache = await caches.open("search");
  return cache.match(key);
}
