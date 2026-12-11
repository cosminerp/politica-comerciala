import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './original.css';
import './density.css';
import './theme.css';
import './responsive.css';
import { App } from './app/App.jsx';
// După stilurile componentelor: tema unitară și derularea într-o singură pagină (2.13.0).
import './shell.css';
// 2.21.0 · Tema platformei Injecție (doar aspectul), ultima.
import './theme-inj.css';
import { installResponsiveTables } from './app/lib/responsive-tables.js';
import { installInputGuard } from './lib/input-guard.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

installResponsiveTables();
installInputGuard();
