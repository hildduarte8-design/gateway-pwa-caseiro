import { precacheAndRoute } from 'workbox-precaching'

const VERSION = '20260810-2015'; // Mude isso toda vez que fizer um deploy importante

// Injeta automaticamente os arquivos gerados pelo build do Vite
precacheAndRoute(self.__WB_MANIFEST)

// Listener para forçar a atualização imediata quando o usuário clica no banner
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// ============================================
// activate
// ============================================
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ============================================
// PUSH NOTIFICATIONS (Seu código original)
// ============================================
self.addEventListener('push', (event) => {
  let data = {
    title: 'Aviso de Cobrança',
    body: 'Sua fatura está próxima do vencimento.'
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: 'https://cdn-icons-png.flaticon.com/512/552/552843.png',
    badge: 'https://cdn-icons-png.flaticon.com/512/552/552843.png',
    vibrate: [100, 50, 100],
    tag: 'cobranca-notification',
    requireInteraction: true,
    data: {
      dateOfArrival: Date.now(),
      primaryKey: '1'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// ============================================
// NOTIFICATION CLICK
// ============================================
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// ============================================
// NOTIFICATION CLOSE
// ============================================
self.addEventListener('notificationclose', (event) => {
  console.log('🔔 Notificação fechada:', event.notification.tag);
});
