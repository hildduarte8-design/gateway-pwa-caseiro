// public/service-worker.js

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// O evento 'fetch' foi removido. 
// Caso no futuro queira implementar cache offline, adicione o event.respondWith() aqui.
