/**
 * Images uploaded through the API are stored as paths relative to the API
 * origin (e.g. `/uploads/<uuid>.jpg`), so the same value works whether the app
 * reaches the backend on localhost, 10.0.2.2 or a LAN IP. Resolve them against
 * the origin of EXPO_PUBLIC_API_URL before rendering. Absolute URLs and
 * `data:` URLs (a freshly picked image not saved yet) pass through unchanged.
 */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  const value = url?.trim();
  if (!value) return null;
  if (!value.startsWith('/')) return value;
  const origin = /^https?:\/\/[^/]+/i.exec(process.env.EXPO_PUBLIC_API_URL ?? '')?.[0];
  return origin ? `${origin}${value}` : value;
}
