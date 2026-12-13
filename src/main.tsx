import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.DEV && new URLSearchParams(location.search).has('torus')) {
  void import('./TorusStudio').then(({ default: Studio }) => root.render(<StrictMode><Studio /></StrictMode>));
} else {
  root.render(<StrictMode><App /></StrictMode>);
}
