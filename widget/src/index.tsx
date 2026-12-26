import { render } from 'preact';
import evidence from '../../shared/evidence.css';
import own from './widget.css';
import { Api, type Config } from './api';
import { App } from './app';

interface Settings {
  bot?: string;
  /** Where Sanad runs, when it is not where the script came from. */
  api?: string;
}

export interface Controls {
  open: () => void;
  close: () => void;
  ask: (question: string) => void;
  /** Change the look or the words at run time, for example for a dark page. */
  set: (change: Change) => void;
}

export type Change = Partial<Pick<Config, 'greeting' | 'suggestions' | 'company'>> & {
  look?: Partial<Config['look']>;
};

declare global {
  interface Window {
    Sanad?: Controls;
    sanadSettings?: Settings;
  }
}

(() => {
  if (window.Sanad) return;
  const script = document.currentScript as HTMLScriptElement | null;
  const settings = window.sanadSettings ?? {};
  const bot = settings.bot ?? script?.dataset.bot;
  const base = settings.api ?? (script ? new URL(script.src).origin : location.origin);
  if (!bot) {
    console.warn('Sanad: the script tag needs data-bot="pk_…". You find it in Sanad under Widget.');
    return;
  }

  // Calls that come before the chat is ready are kept and done then.
  let controls: Controls | undefined;
  const early: ((ready: Controls) => void)[] = [];
  const later = (what: (ready: Controls) => void) => (controls ? what(controls) : early.push(what));
  window.Sanad = {
    open: () => later((c) => c.open()),
    close: () => later((c) => c.close()),
    ask: (question) => later((c) => c.ask(String(question ?? ''))),
    set: (change) => later((c) => c.set(change)),
  };

  const start = async () => {
    const api = new Api(base, bot);
    let config;
    try {
      config = await api.config();
    } catch (problem) {
      console.warn(`Sanad: ${problem instanceof Error ? problem.message : 'no connection'}`);
      return;
    }
    const host = document.createElement('sanad-chat');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(evidence + own);
    root.adoptedStyleSheets = [sheet];
    document.body.append(host);
    render(
      <App
        api={api}
        config={config}
        onReady={(ready) => {
          controls = ready;
          early.splice(0).forEach((what) => what(ready));
        }}
      />,
      root,
    );
  };
  if (document.body) void start();
  else document.addEventListener('DOMContentLoaded', () => void start());
})();
