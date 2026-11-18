export function isTripDetailPathname(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return /^\/trips\/(?!new(?:\/|$))[^/]+/.test(pathname);
}
