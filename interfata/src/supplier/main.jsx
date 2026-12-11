import { createRoot } from 'react-dom/client';
import '../portal/portal.css';
import './supplier.css';
import '../portal/theme.css';
import '../portal/theme-inj.css';
import { SupplierApp } from './SupplierApp';
import { installInputGuard } from '../lib/input-guard.js';

installInputGuard();

createRoot(document.getElementById('portal')).render(<SupplierApp />);
