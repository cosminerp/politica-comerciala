// Pictograme Lucide (aceleași desene și clase CSS ca în lucide-react).
import { forwardRef, createElement } from 'react';

const toPascal = (s) => s.replace(/^([A-Z])|[\s-_]+(\w)/g, (m, a, b) => (b ? b.toUpperCase() : a.toLowerCase())).replace(/^./, (c) => c.toUpperCase());
const toKebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const joinClasses = (...classes) => classes.filter((c, i, all) => Boolean(c) && String(c).trim() !== '' && all.indexOf(c) === i).join(' ').trim();
const hasA11yProp = (props) => Object.keys(props).some((k) => k.startsWith('aria-') || k === 'role' || k === 'title');

export function createIcon(name, nodes) {
  const Icon = forwardRef(({ className = '', children, size, color, strokeWidth, absoluteStrokeWidth, ...rest }, ref) => {
    const width = absoluteStrokeWidth ? (Number(strokeWidth ?? 2) * 24) / Number(size ?? 24) : (strokeWidth ?? 2);
    return createElement(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        width: size ?? 24,
        height: size ?? 24,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: color ?? 'currentColor',
        strokeWidth: width,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        className: joinClasses('lucide', joinClasses(`lucide-${toKebab(toPascal(name))}`, `lucide-${name}`, className)),
        ...(!children && !hasA11yProp(rest) && { 'aria-hidden': 'true' }),
        ...rest,
      },
      [...nodes.map(([tag, attrs]) => createElement(tag, attrs)), ...(Array.isArray(children) ? children : [children])],
    );
  });
  Icon.displayName = toPascal(name);
  return Icon;
}
