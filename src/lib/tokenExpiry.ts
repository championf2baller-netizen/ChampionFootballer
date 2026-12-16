/**
 * JWT expiry helpers.
 *
 * The backend token expires after 7 days. Frontend session/cookie
 * lifetimes must follow the token's own `exp` claim — previously the
 * session was saved for 1 year, so users stayed "logged in" with a
 * dead token and every API call failed instead of logging out.
 */

export function getTokenExpiryMs(token: string | null | undefined): number | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const exp = Number(payload?.exp);
    return Number.isFinite(exp) && exp > 0 ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null | undefined): boolean {
  const expiryMs = getTokenExpiryMs(token);
  // No readable exp claim: treat as expired so a dead session is
  // cleared instead of restored forever.
  if (expiryMs === null) return true;
  return expiryMs <= Date.now();
}

/** Cookie lifetime in days matching the token (js-cookie `expires`). */
export function cookieExpiresDays(token: string | null | undefined): number {
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return 7;
  const days = (expiryMs - Date.now()) / (24 * 60 * 60 * 1000);
  return Math.max(days, 0);
}
