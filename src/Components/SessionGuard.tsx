'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { isTokenExpired } from '@/lib/tokenExpiry';

// Pages anyone may open without a login session.
const PUBLIC_PREFIXES = ['/about', '/contact', '/privacy', '/terms', '/auth/', '/admin/login'];

function isPublicPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

function storedTokens(): string[] {
  const tokens: string[] = [];
  const cookieToken = Cookies.get('token') || Cookies.get('auth_token');
  if (cookieToken) tokens.push(cookieToken);
  try {
    const localToken = window.localStorage.getItem('token');
    if (localToken) tokens.push(localToken);
    const authDataRaw =
      window.localStorage.getItem('authData') || window.sessionStorage.getItem('authData');
    if (authDataRaw) {
      const parsed = JSON.parse(authDataRaw) as { token?: unknown };
      if (typeof parsed?.token === 'string' && parsed.token) tokens.push(parsed.token);
    }
  } catch {
    // Ignore malformed storage; treated as no session below.
  }
  return tokens;
}

function clearSessionArtifacts(): void {
  Cookies.remove('token', { path: '/' });
  Cookies.remove('auth_token', { path: '/' });
  try {
    ['token', 'authData', 'sessionExpiry', 'isAuthenticated', 'user', 'userData'].forEach((key) =>
      window.localStorage.removeItem(key)
    );
    window.sessionStorage.removeItem('authData');
    window.sessionStorage.removeItem('token');
    window.sessionStorage.removeItem('auth_token');
  } catch {
    // Storage may be unavailable; redirect still applies.
  }
}

/**
 * Global session guard: on every protected page, if there is no valid
 * (unexpired) login token, send the user to the login page instead of
 * leaving them on a placeholder/stuck-loading screen. Runs on route
 * change, on window focus, and once a minute so a tab left open past
 * the 7-day token expiry is also caught.
 */
export default function SessionGuard() {
  const pathname = usePathname() || '/';
  const router = useRouter();

  useEffect(() => {
    if (isPublicPath(pathname)) return;

    let cancelled = false;
    const check = () => {
      if (cancelled) return;
      const tokens = storedTokens();
      if (tokens.some((token) => !isTokenExpired(token))) return;
      const hadSession = tokens.length > 0;
      clearSessionArtifacts();
      router.replace(hadSession ? '/?expired=1' : '/');
    };

    // Small delay so a just-completed login can finish writing its
    // token/cookie before we judge the session missing.
    const initialTimer = setTimeout(check, 800);
    const interval = setInterval(check, 60_000);
    window.addEventListener('focus', check);
    return () => {
      cancelled = true;
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener('focus', check);
    };
  }, [pathname, router]);

  return null;
}
