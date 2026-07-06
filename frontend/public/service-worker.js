// ============================================
// Service Worker para PWA + Push Notifications
// ============================================

// 👉 Versão do cache subida de v1 pra v2: isso força o navegador a
// descartar o cache antigo e recachear tudo, incluindo o offline.html novo.
const CACHE_NAME = 'gateway-imperial-v2';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html'
];

// ============================================
// 1. INSTALAÇÃO - Cachear arquivos essenciais
// ============================================
self.addEventListener('install', (event) => {
  console.log('Service Worker instalando...');
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Cache aberto');
      return cache.addAll(URLS_TO_CACHE).catch((err) => {
        console.warn('Alguns arquivos não puderam ser cacheados:', err);
        // Não falhar a instalação se alguns arquivos falharem
      });
    })
  );
  
  // Ativar imediatamente
  self.skipWaiting();
});

// ============================================
// 2. ATIVAÇÃO - Limpar caches antigos
// ============================================
self.addEventListener('activate', (event) => {
  console.log('Service Worker ativando...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deletando cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  // Controlar clientes imediatamente
  return self.clients.claim();
});

// ============================================
// 3. FETCH - Network first, fallback para cache
//    (e para a página offline.html, em caso de navegação)
// ============================================
self.addEventListener('fetch', (event) => {
  // Ignorar requisições não-GET
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Não cachear respostas não-OK
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }

        // Clonar a resposta para usar duas vezes
        const responseToCache = response.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      })
      .catch(() => {
        // Se a rede falhar, tentar cache
        return caches.match(event.request).then((response) => {
          if (response) {
            return response;
          }

          // 👉 NOVO: se for uma navegação (o usuário tentando abrir/trocar
          // de página do app, não uma chamada de API ou um asset), mostra
          // a página offline personalizada em vez do texto genérico.
          if (event.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }

          return new Response(
            'Você está offline. Esse recurso não está disponível.',
            {
              status: 503,
              statusText: 'Service Unavailable',
              headers: new Headers({
                'Content-Type': 'text/plain'
              })
            }
          );
        });
      })
  );
});

// ============================================
// 4. PUSH NOTIFICATIONS
// ============================================
self.addEventListener('push', (event) => {
  let data = {
    title: 'Aviso de Cobrança — Imperial',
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
    requireInteraction: true, // Fica visível até o usuário clicar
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
// 5. NOTIFICATION CLICK - Abrir app ao clicar
// ============================================
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Procurar por uma janela já aberta
      for (let client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      // Se não houver, abrir uma nova
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// ============================================
// 6. NOTIFICATION CLOSE - Eventos de fechamento
// ============================================
self.addEventListener('notificationclose', (event) => {
  console.log('Notificação fechada:', event.notification.tag);
});

console.log('Service Worker carregado com sucesso!');
