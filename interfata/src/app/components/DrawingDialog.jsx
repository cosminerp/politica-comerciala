import * as React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/button-dialog';
import { flexDrawingSvg, flexSpecRows } from '../engine/drawing';
import { flexGeometry, flexMaterialText } from '../engine/flex';

// Desenul tehnic al unui reper flexibil, mărit, cu specificațiile (ca în fișa produsului din portal).

/** Datele desenului din configurație: SVG, specificații; erorile de geometrie nu blochează desenul. */
export function flexDrawingData(fs, fam, cfg) {
  if (!fam || !cfg) return { svg: '', rows: [] };
  let material = '',
    geo = null;
  try {
    material = flexMaterialText(fs, cfg);
  } catch {}
  try {
    geo = flexGeometry(fs, fam, cfg);
  } catch {}
  return {
    svg: flexDrawingSvg(fam, cfg, material),
    rows: flexSpecRows(fam, cfg, {
      familyName: fam.name,
      material,
      netGrams: geo?.netGrams,
      rollKg: geo?.rollKg,
      gramsPerMeter: geo?.gramsPerMeter,
    }),
  };
}

/** Desenul (SVG generat local din cifre, fără text introdus de utilizator). */
export function TechDrawing({ svg, className = '' }) {
  return <div className={'tech-drawing ' + className} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function SpecRows({ rows }) {
  return (
    <dl className="spec-rows">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** `target`: { title, fs, fam, cfg } sau null. */
export function DrawingDialog({ target, onClose }) {
  let data = React.useMemo(
    () => (target ? flexDrawingData(target.fs, target.fam, target.cfg) : null),
    [target],
  );
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog drawing-dialog">
        <DialogHeader>
          <DialogTitle>Desen tehnic · {target?.title || target?.fam?.name}</DialogTitle>
          <DialogDescription>
            Vedere plană, cotată din dimensiunile reperului. Același desen îl vede clientul în portal.
          </DialogDescription>
        </DialogHeader>
        {data && (
          <div className="drawing-dialog-body">
            {data.svg ? (
              <TechDrawing svg={data.svg} className="large" />
            ) : (
              <p className="muted">Desenul apare după ce completezi lățimea.</p>
            )}
            <SpecRows rows={data.rows} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
