import '@fontsource-variable/onest/index.css';
import '@fontsource-variable/unbounded/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

if (import.meta.env.DEV) {
  const scene = new URLSearchParams(location.search).get('scene');
  if (scene) (await import('./dev/scenes.ts')).openScene(scene);
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
