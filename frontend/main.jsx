import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './assets/styles.css';
import { captureInstallPrompt } from './lib/installPrompt';
import { captureGlobalErrors } from './lib/logger';
import { completeLogin, hasLoginResponse } from './lib/keycloak';
import { openInChromeOnAndroid } from './lib/openInChrome';
import { consumeUrlToken } from './lib/urlToken';

captureGlobalErrors();

// Android: prefer Chrome. Must run before consumeUrlToken, which removes the #token= this checks for.
openInChromeOnAndroid();

// Must run before the app reads the saved token.
consumeUrlToken();

// Pasting a new #token= link into an already-open tab only changes the fragment (no page load).
window.addEventListener('hashchange', () => {
  if (consumeUrlToken()) window.location.reload();
});

// The install dialog event can fire before the /install page renders.
captureInstallPrompt();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Coming back from the Keycloak login page: swap the code for a token before the app reads it.
const ready = hasLoginResponse() ? completeLogin() : Promise.resolve();
ready.finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
