'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/hooks';
import {
  getPushPermissionState,
  isPushConfigured,
  onForegroundPush,
  registerWebPushToken,
} from '@/lib/firebaseMessaging';

/**
 * App-shell push wiring (mounted via ClientAppServices, client-only):
 * - When a logged-in user has already granted notification permission,
 *   silently register/refresh this browser's FCM token once per session.
 *   Never prompts here — permission is requested from the profile page.
 * - Foreground pushes show a tappable toast that navigates to data.url.
 * Everything is guarded so logged-out pages and unconfigured Firebase
 * are completely unaffected.
 */
export default function PushNotificationsClient() {
  const { isAuthenticated, token } = useAuth();
  const router = useRouter();
  const registeredForTokenRef = useRef<string | null>(null);

  // Silent token registration, once per session per auth token.
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    if (!isPushConfigured()) return;
    if (getPushPermissionState() !== 'granted') return;
    if (registeredForTokenRef.current === token) return;

    let sessionFlag: string | null = null;
    try {
      sessionFlag = sessionStorage.getItem('cf_push_registered');
    } catch {
      sessionFlag = null;
    }
    if (sessionFlag === token) {
      registeredForTokenRef.current = token;
      return;
    }

    registeredForTokenRef.current = token;
    registerWebPushToken(token)
      .then((fcmToken) => {
        if (fcmToken) {
          try {
            sessionStorage.setItem('cf_push_registered', token);
          } catch {
            // sessionStorage unavailable; the ref guard still applies.
          }
        } else {
          // Allow a later retry (e.g. after login state settles).
          registeredForTokenRef.current = null;
        }
      })
      .catch(() => {
        registeredForTokenRef.current = null;
      });
  }, [isAuthenticated, token]);

  // Foreground push -> tappable toast.
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    if (!isPushConfigured()) return;

    const unsubscribe = onForegroundPush(({ title, body, data }) => {
      const url = data?.url;
      toast.custom(
        (t) => (
          <div
            role="button"
            onClick={() => {
              toast.dismiss(t.id);
              if (url) router.push(url);
            }}
            style={{
              cursor: url ? 'pointer' : 'default',
              background: '#1f1f1f',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.12)',
              borderLeft: '4px solid #00a77f',
              borderRadius: 12,
              padding: '12px 16px',
              maxWidth: 380,
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
              opacity: t.visible ? 1 : 0,
              transition: 'opacity 0.2s ease',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{title}</div>
            {body ? (
              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.4,
                  marginTop: 4,
                  color: 'rgba(255,255,255,0.78)',
                }}
              >
                {body}
              </div>
            ) : null}
          </div>
        ),
        { duration: 6000 },
      );
    });

    return unsubscribe;
  }, [isAuthenticated, token, router]);

  return null;
}
