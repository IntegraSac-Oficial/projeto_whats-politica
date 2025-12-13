const CACHE_NAME = 'onticket-v0.0.6';

const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/static/js/main.js',
  '/static/css/main.css',
  '/favicon.ico'
];

self.addEventListener('install', event => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Cache aberto');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        self.clients.matchAll().then(clients => {
          clients.forEach(client => {
            client.postMessage({
              type: 'UPDATE_AVAILABLE',
              version: CACHE_NAME
            });
          });
        });
      })
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // Ignorar requisições de esquemas não suportados
  const unsupportedSchemes = ['chrome-extension', 'chrome', 'moz-extension', 'safari-extension', 'ms-browser-extension', 'data', 'blob'];
  if (unsupportedSchemes.includes(url.protocol.replace(':', ''))) {
    // Para requisições não suportadas, apenas fazer fetch sem cache
    event.respondWith(fetch(request).catch(() => {
      // Se falhar, retornar uma resposta vazia ao invés de tentar cache
      return new Response('', { status: 404, statusText: 'Not Found' });
    }));
    return;
  }

  // Ignorar requisições do Cloudflare Insights e outros serviços externos que podem causar problemas
  if (url.hostname.includes('cloudflareinsights.com') || 
      url.hostname.includes('cloudflare.com') ||
      url.hostname.includes('analytics') ||
      url.hostname.includes('tracking')) {
    // Apenas fazer fetch sem cache para serviços de analytics
    event.respondWith(fetch(request).catch(() => {
      return new Response('', { status: 200, statusText: 'OK' });
    }));
    return;
  }

  // Apenas fazer cache de requisições GET e do mesmo origin (ou CORS válidas)
  if (request.method !== 'GET') {
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Verificar se a resposta é válida e pode ser cacheada
        if (response && 
            response.status === 200 && 
            response.type === 'basic' &&
            response instanceof Response) {
          try {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                // Verificar novamente se o request é válido antes de fazer cache
                if (request.url && request.url.startsWith('http')) {
                  cache.put(event.request, responseToCache).catch(err => {
                    // Silenciosamente ignorar erros de cache para requisições problemáticas
                    console.debug('Erro ao fazer cache:', err.message);
                  });
                }
              })
              .catch(err => {
                // Ignorar erros de abertura de cache
                console.debug('Erro ao abrir cache:', err.message);
              });
          } catch (err) {
            // Ignorar erros ao clonar resposta
            console.debug('Erro ao clonar resposta:', err.message);
          }
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];

  event.waitUntil(
    Promise.all([
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheWhitelist.indexOf(cacheName) === -1) {
              return caches.delete(cacheName);
            }
          })
        );
      }),
      self.clients.claim(),
      self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'UPDATE_AVAILABLE',
            version: CACHE_NAME
          });
        });
      })
    ])
  );
});

self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CHECK_UPDATE') {
  }
});