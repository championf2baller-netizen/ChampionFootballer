/* Champion Footballer — Firebase Cloud Messaging service worker (web push).
 *
 * The public Firebase config is passed in the registration URL query string
 * by src/lib/firebaseMessaging.ts, so nothing is hardcoded here. If the
 * config is missing this worker simply does nothing.
 *
 * Contract: data payload carries { category, type, screen, matchId,
 * leagueId, url } (all strings). Tapping a notification opens data.url
 * (e.g. /match/{matchId} or /rewards), defaulting to /home.
 */

importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js');

(function () {
  var params = new URLSearchParams(self.location.search);
  var config = {
    apiKey: params.get('apiKey') || '',
    authDomain: params.get('authDomain') || '',
    projectId: params.get('projectId') || '',
    messagingSenderId: params.get('messagingSenderId') || '',
    appId: params.get('appId') || '',
  };

  if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
    try {
      firebase.initializeApp(config);
      var messaging = firebase.messaging();

      messaging.onBackgroundMessage(function (payload) {
        var data = (payload && payload.data) || {};
        var notification = (payload && payload.notification) || {};
        var title = notification.title || data.title || 'Champion Footballer';
        var body = notification.body || data.body || '';

        self.registration.showNotification(title, {
          body: body,
          icon: '/favicon.ico',
          data: data,
        });
      });
    } catch (error) {
      // Never crash the service worker; push just stays inactive.
      console.warn('[push-sw] Firebase init failed:', error);
    }
  }

  self.addEventListener('notificationclick', function (event) {
    event.notification.close();

    var data = (event.notification && event.notification.data) || {};
    var targetUrl = data.url || '/home';
    var absoluteUrl = new URL(targetUrl, self.location.origin).href;

    event.waitUntil(
      clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then(function (clientList) {
          for (var i = 0; i < clientList.length; i++) {
            var client = clientList[i];
            if (client.url.indexOf(self.location.origin) === 0 && 'focus' in client) {
              if ('navigate' in client) {
                return client.navigate(absoluteUrl).then(function (navigated) {
                  return (navigated || client).focus();
                });
              }
              return client.focus();
            }
          }
          if (clients.openWindow) {
            return clients.openWindow(absoluteUrl);
          }
          return undefined;
        })
        .catch(function () {
          if (clients.openWindow) {
            return clients.openWindow(absoluteUrl);
          }
          return undefined;
        }),
    );
  });
})();
