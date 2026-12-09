import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {recoverFromChunkLoadError} from './utils/lazyChunks';

// Register the PWA service worker in production builds only.
// In development, unregister any previously installed dev SW so dynamic Vite
// module imports are never intercepted by stale service-worker caches.
if (import.meta.env.PROD) {
  registerSW({immediate: true});
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const registration of registrations) {
        void registration.unregister();
      }
    })
    .catch(() => {});
}

// Automatically recover from stale hashed chunk URLs after fresh deployments
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverFromChunkLoadError();
  });
}

createRoot(document.getElementById('root')!).render(<App />);
