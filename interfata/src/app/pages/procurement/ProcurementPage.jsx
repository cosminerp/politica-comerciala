import * as React from 'react';
import './procurement.css';
import { focusTo } from '../../lib/focus';
import { AchContext, Loading } from './ach-common';
import { HomeView } from './HomeView';
import { OrdersView } from './OrdersView';
import { SuppliersView } from './SuppliersView';
import { ProductsView } from './ProductsView';
import { PricesView } from './PricesView';
import { ReportsView } from './ReportsView';
import { SettingsView } from './SettingsView';

// Modulul Achiziții în platformă: același login, meniul „Achiziții”, aceeași structură (liste, fișe, secțiuni).
// Datele stau în baza actuală (settings), fără tabele noi; furnizorii au portalul lor (/furnizor).

var VIEWS = {
  'ach-home': HomeView,
  'ach-orders': OrdersView,
  'ach-suppliers': SuppliersView,
  'ach-products': ProductsView,
  'ach-prices': PricesView,
  'ach-reports': ReportsView,
  'ach-settings': SettingsView,
};

export function ProcurementPage({ page, boot, refreshBoot, go }) {
  let open = React.useCallback(
    (kind, arg) => {
      // Pe aceeași pagină, ținta ajunge direct la ea (fără reîncărcarea paginii).
      let to = (target, t) => focusTo(target === page ? null : go, target, t);
      if (kind === 'order') return to('ach-orders', { id: arg });
      if (kind === 'supplier') return to('ach-suppliers', { id: arg });
      if (kind === 'product') return to('ach-products', { id: arg });
      if (kind === 'new-order') return to('ach-orders', { newOrder: arg || {} });
      if (kind === 'orders-view') return to('ach-orders', { view: arg });
      if (kind === 'prices-tab') return to('ach-prices', { tab: arg });
    },
    [go, page],
  );
  if (!boot) return <Loading />;
  let View = VIEWS[page] || HomeView;
  return (
    <AchContext.Provider value={{ boot, refreshBoot, go, open }}>
      <div className="ach-page" data-ach-page={page}>
        <View />
      </div>
    </AchContext.Provider>
  );
}
