import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import RetroStatesShowcase from './components/ui/RetroStatesShowcase';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found in document');
}

const Root = new URLSearchParams(window.location.search).has('showcase')
  ? RetroStatesShowcase
  : App;

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
