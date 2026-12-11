import * as React from 'react';
import { createRoot } from 'react-dom/client';
import './portal.css';
import './theme.css';
import './theme-inj.css';
import { PortalApp } from './PortalApp';
import { installInputGuard } from '../lib/input-guard.js';

installInputGuard();

createRoot(document.getElementById('portal')).render(<PortalApp />);
