import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { backend } from './backend';
import { App } from './components/app';
import { GameProvider } from './game/context';
import { createGameStore } from './game/store';
import { getMessages, resolveLanguage } from './i18n';
import '@fontsource-variable/familjen-grotesk';
import './styles/index.css';

function track(name: string): void {
  // Statistics are best effort: a failed counter must never get in the way of the game.
  backend.increment(name).catch(() => undefined);
}

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : undefined;

const store = createGameStore({
  onGameStarted: () => track('gamesStarted'),
  onGameWon: (round) => track(`gamesWonRound${round}`),
  onGameLost: () => track('gamesLost')
}, seed);

if (import.meta.env.DEV || params.has('debug')) {
  const { installDebug } = await import('./debug');
  installDebug(store);
}

const language = resolveLanguage(navigator.languages);
document.documentElement.lang = language;

createRoot(document.getElementById('cornball')!).render(
  <StrictMode>
    <IntlProvider locale={navigator.language} messages={getMessages(language)} defaultLocale="en">
      <GameProvider store={store}>
        <App />
      </GameProvider>
    </IntlProvider>
  </StrictMode>
);

// Only a build has a service worker (see src/sw.js). Without one the game works as before.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
