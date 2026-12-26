import {
  formatLinearForm,
  formatRational,
  makeRational,
  rAdd,
  rDiv,
  rIsZero,
  rMul,
  rSub,
  rToNumber,
} from '../core/rational';
import { type Rational } from '../core/types';

export type LineDef = {
  m: Rational;
  c: Rational;
  label?: string;
};

export type IntersectionResult =
  | { kind: 'point'; x: Rational; y: Rational; description: string }
  | { kind: 'parallel'; description: string }
  | { kind: 'coincident'; description: string };

/** Compute exact rational intersection of two linear functions y = m1*x + c1 and y = m2*x + c2. */
export function computeExactIntersection(l1: LineDef, l2: LineDef): IntersectionResult {
  const dm = rSub(l1.m, l2.m);
  const dc = rSub(l2.c, l1.c);
  if (!dm.ok || !dc.ok) {
    return { kind: 'parallel', description: 'Out of exact arithmetic bounds.' };
  }
  if (rIsZero(dm.value)) {
    if (rIsZero(dc.value)) {
      return {
        kind: 'coincident',
        description: 'Both equations describe the exact same line (infinitely many intersections).',
      };
    }
    return {
      kind: 'parallel',
      description: 'The lines have the same gradient and different intercepts, so they are parallel and never intersect.',
    };
  }
  const xRes = rDiv(dc.value, dm.value);
  if (!xRes.ok) {
    return { kind: 'parallel', description: 'Could not compute intersection.' };
  }
  const mx = rMul(l1.m, xRes.value);
  if (!mx.ok) return { kind: 'parallel', description: 'Could not compute y-coordinate.' };
  const yRes = rAdd(mx.value, l1.c);
  if (!yRes.ok) return { kind: 'parallel', description: 'Could not compute y-coordinate.' };

  return {
    kind: 'point',
    x: xRes.value,
    y: yRes.value,
    description: `Exact intersection at (${formatRational(xRes.value)}, ${formatRational(yRes.value)}).`,
  };
}

export type CoordinateRow = {
  x: number;
  y1: string;
  y2?: string;
  isIntersection?: boolean;
};

/** Generate exact rational coordinate table for accessibility and numerical agreement checks. */
export function buildCoordinateTable(
  l1: LineDef,
  l2: LineDef | undefined,
  xValues: number[],
): CoordinateRow[] {
  const intersection = l2 ? computeExactIntersection(l1, l2) : null;
  const intXNum = intersection && intersection.kind === 'point' ? rToNumber(intersection.x) : null;

  return xValues.map((x) => {
    const xr = makeRational(x);
    const y1m = rMul(l1.m, xr);
    const y1 = y1m.ok ? rAdd(y1m.value, l1.c) : null;
    let y2Str: string | undefined;
    if (l2) {
      const y2m = rMul(l2.m, xr);
      const y2 = y2m.ok ? rAdd(y2m.value, l2.c) : null;
      y2Str = y2 && y2.ok ? formatRational(y2.value) : '—';
    }
    return {
      x,
      y1: y1 && y1.ok ? formatRational(y1.value) : '—',
      y2: y2Str,
      isIntersection: intXNum !== null && Math.abs(x - intXNum) < 1e-9,
    };
  });
}

export function describeLineAccessible(l: LineDef): string {
  return `Line y = ${formatLinearForm(l.m, l.c)} with gradient ${formatRational(l.m)} and y-intercept ${formatRational(l.c)}.`;
}
