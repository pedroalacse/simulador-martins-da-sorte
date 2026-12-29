
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { contarVisita } from './lib/visita';

const Painel = React.lazy(() => import('./components/Painel'));
// painel do dono: fora do menu e protegido por senha no servidor
const noPainel = window.location.hash === '#painel';
if (!noPainel) contarVisita();
window.addEventListener('hashchange', () => {
  if ((window.location.hash === '#painel') !== noPainel) window.location.reload();
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {noPainel ? <React.Suspense fallback={null}><Painel /></React.Suspense> : <App />}
  </React.StrictMode>
);
