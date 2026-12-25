import {createRoot} from 'react-dom/client';
import {initInstallPrompt} from './hooks/useInstallPrompt';
import App from './App.tsx';
import './index.css';

initInstallPrompt();
createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failures (e.g., private browsing or unsupported context)
    });
  });
}
