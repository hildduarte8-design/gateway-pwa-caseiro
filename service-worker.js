// ============================================
// Service Worker para PWA + Push Notifications
// ============================================

// 👉 Timestamp de versão - muda a cada deploy
// Isso força limpeza de cache automaticamente
/* ==========================================================================
   ⚠️ ÚNICO PONTO DE ATENÇÃO PARA DEPLOYS ⚠️
   
   Você precisa lembrar de mudar o timestamp abaixo toda vez que fizer o deploy
   de algo importante (correções de bugs, novas features, etc).
   
   Se você alterar o código do sistema mas esquecer de atualizar esse valor,
   o navegador dos clientes vai continuar usando o cache antigo e eles não 
   verão as novidades de imediato.
   
   SUGESTÃO RÁPIDA: Apenas mude os números no final da string usando o 
   formato AnoMêsDia-HoraMinuto (ex: 20260707-1200) para forçar a atualização 
   automática em todos os dispositivos dos usuários.
   
   De resto, este arquivo está perfeito e pronto. Não mexa em mais nada.
   ========================================================================== */
const CACHE_VERSION = 'gateway-imperial-20260707-1200';
const CACHE_VERSION = 'gateway-imperial-20260706-2100';
const CACHE_NAME = `cache-${CACHE_VERSION}`;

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
  console.log('🔧 Service Worker instalando - Cache:', CACHE_NAME);
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('✅ Cache aberto');
      return cache.addAll(URLS_TO_CACHE).catch((err) => {
        console.warn('⚠️ Alguns arquivos não puderam ser cacheados:', err);
      });
    })
  );
  
  self.skipWaiting();
});

// ============================================
// 2. ATIVAÇÃO - Limpar caches antigos
// ============================================
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker ativando - Limpando caches antigos');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          // Deleta qualquer cache que NÃO seja o atual
          if (cacheName !== CACHE_NAME && cacheName.startsWith('cache-')) {
            console.log('🗑️ Deletando cache antigo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  return self.clients.claim();
});

// ============================================
// 3. FETCH - Network first, fallback para cache
// ============================================
self.addEventListener('fetch', (event) => {
  // Ignorar requisições não-GET
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }

        const responseToCache = response.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((response) => {
          if (response) {
            return response;
          }

          // Se for navegação e não tiver em cache, mostra offline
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
// 5. NOTIFICATION CLICK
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
// 6. NOTIFICATION CLOSE
// ============================================
self.addEventListener('notificationclose', (event) => {
  console.log('🔔 Notificação fechada:', event.notification.tag);
});

console.log('✅ Service Worker carregado - Cache:', CACHE_NAME);
