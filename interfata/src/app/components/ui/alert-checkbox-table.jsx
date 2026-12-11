import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { CheckIcon } from '../../icons';
import { Button, cn } from './button-dialog';

export function AlertDialog({ ...e }) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...e} />;
}
export function AlertDialogPortal({ ...e }) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...e} />;
}
export function AlertDialogOverlay({ className: e, ...t }) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        e,
      )}
      {...t}
    />
  );
}
export function AlertDialogContent({ className: e, size: t = 'default', ...n }) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-size={t}
        className={cn(
          'group/alert-dialog-content fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 data-[size=sm]:max-w-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[size=default]:sm:max-w-lg',
          e,
        )}
        {...n}
      />
    </AlertDialogPortal>
  );
}
export function AlertDialogHeader({ className: e, ...t }) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        'grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-6 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]',
        e,
      )}
      {...t}
    />
  );
}
export function AlertDialogFooter({ className: e, ...t }) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
        e,
      )}
      {...t}
    />
  );
}
export function AlertDialogTitle({ className: e, ...t }) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        'text-lg font-semibold sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2',
        e,
      )}
      {...t}
    />
  );
}
export function AlertDialogDescription({ className: e, ...t }) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn('text-sm text-muted-foreground', e)}
      {...t}
    />
  );
}
export function AlertDialogAction({ className: e, variant: t = 'default', size: n = 'default', ...r }) {
  return (
    <Button variant={t} size={n} asChild={true}>
      <AlertDialogPrimitive.Action data-slot="alert-dialog-action" className={cn(e)} {...r} />
    </Button>
  );
}
export function AlertDialogCancel({ className: e, variant: t = 'outline', size: n = 'default', ...r }) {
  return (
    <Button variant={t} size={n} asChild={true}>
      <AlertDialogPrimitive.Cancel data-slot="alert-dialog-cancel" className={cn(e)} {...r} />
    </Button>
  );
}
export function Checkbox({ className: e, ...t }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:bg-input/30 dark:aria-invalid:ring-destructive/40 dark:data-[state=checked]:bg-primary',
        e,
      )}
      {...t}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
// 2.19.0 · Viteză: un singur observator pentru toate tabelele. La fiecare schimbare de mărime se citesc întâi
// toate măsurile (aspectul paginii e deja calculat), apoi se scriu valorile. Înainte, fiecare tabel își măsura antetul
// imediat la montare și forța recalcularea întregii pagini — la Produse (zeci de tabele) asta dura secunde.
var tableOwner = new WeakMap(),
  tableObserver = null;
function measureTables(entries) {
  let boxes = new Set();
  for (let x of entries) {
    let box = tableOwner.get(x.target);
    box && box.isConnected && boxes.add(box);
  }
  let read = [...boxes].map((box) => {
    let head = box.querySelector('table')?.tHead;
    return [
      box,
      Math.ceil(head ? head.getBoundingClientRect().height : 0),
      box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1,
    ];
  });
  for (let [box, h, scroll] of read) {
    box.__headH !== h && ((box.__headH = h), box.style.setProperty('--table-heading-height', h + 'px'));
    let ti = scroll ? 0 : -1;
    box.tabIndex !== ti && (box.tabIndex = ti);
    box.dataset.scrollable !== String(scroll) && (box.dataset.scrollable = String(scroll));
  }
}
export function Table({ className: e, ...t }) {
  let n = React.useRef(null);
  return (
    React.useEffect(() => {
      let box = n.current;
      if (!box) return;
      let table = box.querySelector('table'),
        head = table?.tHead,
        targets = [box, table, head].filter(Boolean);
      tableObserver ??= new ResizeObserver(measureTables);
      for (let x of targets) (tableOwner.set(x, box), tableObserver.observe(x));
      return () => {
        for (let x of targets) (tableObserver.unobserve(x), tableOwner.delete(x));
      };
    }, []),
    (
      <div
        ref={n}
        data-slot="table-container"
        className="relative w-full overflow-x-auto"
        role="region"
        tabIndex={-1}
        aria-label={t['aria-label'] || 'Tabel derulabil'}
      >
        <table data-slot="table" className={cn('w-full caption-bottom text-sm', e)} {...t} />
      </div>
    )
  );
}
export function TableHeader({ className: e, ...t }) {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b', e)} {...t} />;
}
export function TableBody({ className: e, ...t }) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', e)} {...t} />;
}
export function TableRow({ className: e, ...t }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
        e,
      )}
      {...t}
    />
  );
}
export function TableHead({ className: e, ...t }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
        e,
      )}
      {...t}
    />
  );
}
export function TableCell({ className: e, ...t }) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        'p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
        e,
      )}
      {...t}
    />
  );
}
