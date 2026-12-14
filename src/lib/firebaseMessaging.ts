// Firebase Cloud Messaging (web push) helpers.
//
// Everything here is defensive: if the NEXT_PUBLIC_FIREBASE_* env vars are
// missing, the browser does not support push, or anything throws, these
// functions no-op / return null instead of breaking the app. The firebase
// SDK is loaded with dynamic import() so SSR and the initial bundle never
// depend on it.
//
// Contract: ~/workspace/champion-footballer-push/CONTRACT.md
// - POST /notifications/devices { token, platform: 'web' }
// - GET  /notifications/preferences
// - PUT  /notifications/preferences (any subset of the three booleans)

import type { Messaging } from 'firebase/messaging';

export interface NotificationPreferences {
  matchReminders: boolean;
  statsReminders: boolean;
  achievements: boolean;
}

export interface ForegroundPush {
  title: string;
  body: string;
  data: Record<string, string>;
}

export type PushPermissionState = NotificationPermission | 'unsupported';

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  messagingSenderId: string;
  appId: string;
  vapidKey: string;
}

function getFirebaseConfig(): FirebaseWebConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '',
  };
}

/** True only when every env var needed for web push is present. */
export function isPushConfigured(): boolean {
  const config = getFirebaseConfig();
  return Boolean(
    config.apiKey &&
      config.projectId &&
      config.messagingSenderId &&
      config.appId &&
      config.vapidKey,
  );
}

/** Current browser notification permission, or 'unsupported'. */
export function getPushPermissionState(): PushPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

let messagingPromise: Promise<Messaging | null> | null = null;

/**
 * Lazily initialise Firebase Messaging. Returns null when push is not
 * configured, not supported in this browser, or anything fails.
 */
export function initFirebaseMessaging(): Promise<Messaging | null> {
  if (messagingPromise) return messagingPromise;

  messagingPromise = (async () => {
    try {
      if (typeof window === 'undefined') return null;
      if (!isPushConfigured()) return null;
      if (!('serviceWorker' in navigator) || !('Notification' in window)) return null;

      const [{ initializeApp, getApps }, { getMessaging, isSupported }] =
        await Promise.all([import('firebase/app'), import('firebase/messaging')]);

      if (!(await isSupported())) return null;

      const config = getFirebaseConfig();
      const app =
        getApps().length > 0
          ? getApps()[0]
          : initializeApp({
              apiKey: config.apiKey,
              authDomain: config.authDomain || undefined,
              projectId: config.projectId,
              messagingSenderId: config.messagingSenderId,
              appId: config.appId,
            });

      return getMessaging(app);
    } catch (error) {
      console.warn('[push] Firebase Messaging init failed:', error);
      return null;
    }
  })();

  return messagingPromise;
}

/**
 * Register this browser for push and send the FCM token to the backend.
 * Only runs when notification permission is already granted; never prompts.
 * Returns the FCM token, or null if registration was not possible.
 */
export async function registerWebPushToken(authToken: string): Promise<string | null> {
  try {
    if (!authToken) return null;
    if (typeof window === 'undefined') return null;
    if (!isPushConfigured()) return null;
    if (getPushPermissionState() !== 'granted') return null;
    if (!('serviceWorker' in navigator)) return null;

    const messaging = await initFirebaseMessaging();
    if (!messaging) return null;

    const { getToken } = await import('firebase/messaging');
    const config = getFirebaseConfig();

    // Pass the public Firebase config to the service worker via query string
    // so public/firebase-messaging-sw.js needs no hardcoded values.
    const params = new URLSearchParams({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
    });
    const serviceWorkerRegistration = await navigator.serviceWorker.register(
      `/firebase-messaging-sw.js?${params.toString()}`,
      { scope: '/firebase-cloud-messaging-push-scope' },
    );

    const fcmToken = await getToken(messaging, {
      vapidKey: config.vapidKey,
      serviceWorkerRegistration,
    });
    if (!fcmToken) return null;

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/notifications/devices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token: fcmToken, platform: 'web' }),
    });
    if (!response.ok) {
      console.warn('[push] Device token registration failed:', response.status);
      return null;
    }

    return fcmToken;
  } catch (error) {
    console.warn('[push] registerWebPushToken failed:', error);
    return null;
  }
}

/**
 * Ask the browser for notification permission (must be called from a user
 * gesture) and, if granted, register the push token. Returns the resulting
 * permission state.
 */
export async function requestPushPermissionAndRegister(
  authToken: string,
): Promise<PushPermissionState> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await registerWebPushToken(authToken);
    }
    return permission;
  } catch (error) {
    console.warn('[push] requestPushPermissionAndRegister failed:', error);
    return getPushPermissionState();
  }
}

/**
 * Listen for push messages while the app is in the foreground.
 * Returns an unsubscribe function.
 */
export function onForegroundPush(callback: (push: ForegroundPush) => void): () => void {
  let unsubscribe: (() => void) | null = null;
  let cancelled = false;

  (async () => {
    try {
      const messaging = await initFirebaseMessaging();
      if (!messaging || cancelled) return;
      const { onMessage } = await import('firebase/messaging');
      if (cancelled) return;
      unsubscribe = onMessage(messaging, (payload) => {
        try {
          callback({
            title: payload.notification?.title || payload.data?.title || 'Champion Footballer',
            body: payload.notification?.body || payload.data?.body || '',
            data: (payload.data || {}) as Record<string, string>,
          });
        } catch (error) {
          console.warn('[push] Foreground push handler failed:', error);
        }
      });
    } catch (error) {
      console.warn('[push] onForegroundPush failed:', error);
    }
  })();

  return () => {
    cancelled = true;
    if (unsubscribe) unsubscribe();
  };
}

async function preferencesRequest(
  authToken: string,
  method: 'GET' | 'PUT',
  body?: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/notifications/preferences`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: { success?: boolean; preferences?: NotificationPreferences; message?: string } | null =
    null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response; handled by the status check below.
  }

  if (!response.ok || !data?.preferences) {
    throw new Error(data?.message || `Failed to ${method === 'GET' ? 'load' : 'save'} notification preferences`);
  }
  return data.preferences;
}

export function fetchNotificationPreferences(
  authToken: string,
): Promise<NotificationPreferences> {
  return preferencesRequest(authToken, 'GET');
}

export function updateNotificationPreferences(
  authToken: string,
  partial: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  return preferencesRequest(authToken, 'PUT', partial);
}
