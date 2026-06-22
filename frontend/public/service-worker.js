// Service Worker para PWA e Push Notifications

self.addEventListener('push', function(event) {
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
    data: {
      dateOfArrival: Date.now(),
      primaryKey: '1'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
