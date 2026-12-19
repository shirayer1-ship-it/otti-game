import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { Gallery, LetterGallery, AidIcon } from './dev/Gallery';
import { GanApp } from './gan/GanApp';

const GAN = (import.meta as any).env?.VITE_APP === 'gan';

const dev = new URLSearchParams(location.search).get('dev');
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{dev === 'otti' ? <Gallery /> : dev === 'letters' ? <LetterGallery /> : dev === 'aid' ? <AidIcon id={new URLSearchParams(location.search).get('l') ?? 'bet'} /> : GAN ? <GanApp /> : <App />}</React.StrictMode>,
);

// Dev-only hooks for automated UI tests (stripped from production builds).
if (import.meta.env.DEV) {
  Promise.all([import('./game/nav'), import('./progress/store')]).then(([nav, store]) => {
    (window as any).__otti = { nav, store };
  });
}
