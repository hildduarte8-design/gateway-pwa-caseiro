// public/service-worker.js

self.addEventListener('install', () => {
  // Aguarda o comando explícito da aplicação para ativar
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Ouve o comando enviado ao clicar em "Atualizar Agora"
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
