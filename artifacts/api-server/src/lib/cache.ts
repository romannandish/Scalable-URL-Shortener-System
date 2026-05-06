/**
 * Simple in-memory LRU-style cache for shortCode → originalUrl mappings.
 * Reduces DB calls for frequently accessed short codes, keeping redirect
 * latency well under 150ms.
 */

const cache = new Map<string, string>();
const MAX_SIZE = 10_000;

export function cacheGet(shortCode: string): string | undefined {
  return cache.get(shortCode);
}

export function cacheSet(shortCode: string, originalUrl: string): void {
  if (cache.size >= MAX_SIZE) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
  cache.set(shortCode, originalUrl);
}

export function cacheDelete(shortCode: string): void {
  cache.delete(shortCode);
}
