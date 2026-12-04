import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './styles/global.css';
import App from './App';

const root = document.getElementById('root');
let initialData = null;
try {
  const stateElement = document.getElementById('ea-prerender-state');
  initialData = stateElement ? JSON.parse(stateElement.textContent) : null;
} catch {
  initialData = null;
}

const application = (
  <StrictMode>
    <App initialData={initialData} deferAuthStorage={root?.dataset.prerendered === 'true'} />
  </StrictMode>
);

if (root?.dataset.prerendered === 'true') {
  hydrateRoot(root, application);
} else {
  createRoot(root).render(application);
}
