import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
let initialized = false;

function notify() {
  listeners.forEach((cb) => cb());
}

export function initInstallPrompt() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

// Start listening immediately when module is imported so early events are never missed
initInstallPrompt();

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
}

export function useInstallPrompt() {
  const [canPrompt, setCanPrompt] = useState(false);
  const [installed, setInstalled] = useState(isRunningStandalone);
  const [isIos] = useState(detectIos);

  useEffect(() => {
    initInstallPrompt();
    const sync = () => {
      setCanPrompt(deferredPrompt !== null);
      setInstalled(isRunningStandalone());
    };
    sync();
    listeners.add(sync);

    const media = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayChange = () => sync();
    media?.addEventListener?.('change', onDisplayChange);

    return () => {
      listeners.delete(sync);
      media?.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    notify();
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalled(true);
    }
    return choice.outcome;
  };

  return {
    installed,
    canPrompt,
    isIos: !installed && !canPrompt && isIos,
    canShow: !installed,
    promptInstall,
  };
}
