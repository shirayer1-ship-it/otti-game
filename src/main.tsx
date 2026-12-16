import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { Gallery } from './dev/Gallery';

const dev = new URLSearchParams(location.search).get('dev');
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{dev === 'otti' ? <Gallery /> : <App />}</React.StrictMode>,
);

// Dev-only hooks for automated UI tests (stripped from production builds).
if (import.meta.env.DEV) {
  Promise.all([import('./game/nav'), import('./progress/store')]).then(([nav, store]) => {
    (window as any).__otti = { nav, store };
  });
}
