import { err, LIMITS, ok, type MathError, type Rational, type Result } from './types';

const ZERO_BIG = 0n;
const ONE_BIG = 1n;

export const R_ZERO: Rational = { n: '0', d: '1' };
export const R_ONE: Rational = { n: '1', d: '1' };
export const R_NEG_ONE: Rational = { n: '-1', d: '1' };

export function bigAbs(a: bigint): bigint {
  return a < ZERO_BIG ? -a : a;
}

export function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== ZERO_BIG) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === ZERO_BIG ? ONE_BIG : x;
}

function checkBitLimit(n: bigint, d: bigint): boolean {
  const maxLen = Math.max(bigAbs(n).toString(2).length, bigAbs(d).toString(2).length);
  return maxLen <= LIMITS.MAX_BIT_LENGTH;
}

export function makeRationalBig(num: bigint, den: bigint = ONE_BIG): Result<Rational, MathError> {
  if (den === ZERO_BIG) {
    return err({ code: 'DIVISION_BY_ZERO', message: 'Division by zero is undefined.' });
  }
  if (num === ZERO_BIG) {
    return ok(R_ZERO);
  }
  const sign = den < ZERO_BIG ? -ONE_BIG : ONE_BIG;
  const nSigned = num * sign;
  const dPos = bigAbs(den);
  const g = bigGcd(nSigned, dPos);
  const nFinal = nSigned / g;
  const dFinal = dPos / g;
  if (!checkBitLimit(nFinal, dFinal)) {
    return err({
      code: 'OVER_BIT_LIMIT',
      message: 'Intermediate number exceeded the safe exact arithmetic limit.',
    });
  }
  return ok({ n: nFinal.toString(), d: dFinal.toString() });
}

export function makeRational(n: number | bigint, d: number | bigint = 1): Rational {
  const res = makeRationalBig(BigInt(n), BigInt(d));
  if (!res.ok) throw new Error(res.error.message);
  return res.value;
}

export function toBigPair(r: Rational): [bigint, bigint] {
  return [BigInt(r.n), BigInt(r.d)];
}

export function fromDecimalString(raw: string): Result<Rational, MathError> {
  const cleaned = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return err({ code: 'UNKNOWN', message: `Invalid numeric literal: ${raw}` });
  }
  const parts = cleaned.split('.');
  if (parts.length === 1) {
    if (parts[0].length > LIMITS.MAX_INTEGER_DIGITS) {
      return err({ code: 'OVER_BIT_LIMIT', message: 'Integer literal exceeds 100 digits.' });
    }
    return makeRationalBig(BigInt(parts[0]), ONE_BIG);
  }
  const [intPart, fracPart] = parts;
  if (intPart.length + fracPart.length > LIMITS.MAX_INTEGER_DIGITS) {
    return err({ code: 'OVER_BIT_LIMIT', message: 'Decimal literal exceeds 100 digits.' });
  }
  const den = 10n ** BigInt(fracPart.length);
  const num = BigInt(intPart + fracPart);
  return makeRationalBig(num, den);
}

export function rAdd(a: Rational, b: Rational): Result<Rational, MathError> {
  const [an, ad] = toBigPair(a);
  const [bn, bd] = toBigPair(b);
  return makeRationalBig(an * bd + bn * ad, ad * bd);
}

export function rSub(a: Rational, b: Rational): Result<Rational, MathError> {
  const [an, ad] = toBigPair(a);
  const [bn, bd] = toBigPair(b);
  return makeRationalBig(an * bd - bn * ad, ad * bd);
}

export function rMul(a: Rational, b: Rational): Result<Rational, MathError> {
  const [an, ad] = toBigPair(a);
  const [bn, bd] = toBigPair(b);
  return makeRationalBig(an * bn, ad * bd);
}

export function rDiv(a: Rational, b: Rational): Result<Rational, MathError> {
  const [an, ad] = toBigPair(a);
  const [bn, bd] = toBigPair(b);
  if (bn === ZERO_BIG) {
    return err({ code: 'DIVISION_BY_ZERO', message: 'Cannot divide by zero.' });
  }
  return makeRationalBig(an * bd, ad * bn);
}

export function rNeg(a: Rational): Rational {
  const [an, ad] = toBigPair(a);
  if (an === ZERO_BIG) return R_ZERO;
  return { n: (-an).toString(), d: ad.toString() };
}

export function rAbs(a: Rational): Rational {
  const [an, ad] = toBigPair(a);
  return { n: bigAbs(an).toString(), d: ad.toString() };
}

export function rPow(base: Rational, exp: Rational): Result<Rational, MathError> {
  const [en, ed] = toBigPair(exp);
  if (ed !== ONE_BIG) {
    return err({
      code: 'UNSUPPORTED_EXPONENT',
      message: 'Only whole-number exponents are supported in exact rational arithmetic.',
    });
  }
  if (bigAbs(en) > BigInt(LIMITS.MAX_EXPONENT_ABS)) {
    return err({
      code: 'UNSUPPORTED_EXPONENT',
      message: `Exponents are bounded between -${LIMITS.MAX_EXPONENT_ABS} and ${LIMITS.MAX_EXPONENT_ABS}.`,
    });
  }
  const [bn, bd] = toBigPair(base);
  if (en === ZERO_BIG) {
    if (bn === ZERO_BIG) {
      return err({ code: 'UNKNOWN', message: '0^0 is treated as indeterminate.' });
    }
    return ok(R_ONE);
  }
  if (en < ZERO_BIG) {
    if (bn === ZERO_BIG) {
      return err({ code: 'DIVISION_BY_ZERO', message: 'Zero cannot be raised to a negative exponent.' });
    }
    const p = -en;
    return makeRationalBig(bd ** p, bn ** p);
  }
  return makeRationalBig(bn ** en, bd ** en);
}

export function rEq(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function rIsZero(a: Rational): boolean {
  return a.n === '0';
}

export function rIsPositive(a: Rational): boolean {
  return BigInt(a.n) > ZERO_BIG;
}

export function rIsNegative(a: Rational): boolean {
  return BigInt(a.n) < ZERO_BIG;
}

export function rIsInteger(a: Rational): boolean {
  return a.d === '1';
}

export function rCmp(a: Rational, b: Rational): -1 | 0 | 1 {
  const [an, ad] = toBigPair(a);
  const [bn, bd] = toBigPair(b);
  const left = an * bd;
  const right = bn * ad;
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function rToNumber(a: Rational): number {
  return Number(a.n) / Number(a.d);
}

export function formatRational(r: Rational): string {
  if (r.d === '1') return r.n;
  return `${r.n}/${r.d}`;
}

export function formatRationalUnicode(r: Rational): string {
  const s = formatRational(r);
  return s.replace('-', '−');
}

export function rationalToSpoken(r: Rational): string {
  if (r.d === '1') return r.n.startsWith('-') ? `negative ${r.n.slice(1)}` : r.n;
  const neg = r.n.startsWith('-');
  const num = neg ? r.n.slice(1) : r.n;
  return `${neg ? 'negative ' : ''}${num} over ${r.d}`;
}

/** Format a rational as an exact finite decimal if denominator has only prime factors 2 and 5. */
export function rToExactDecimal(r: Rational): string | null {
  const [n0, d0] = toBigPair(r);
  const neg = n0 < ZERO_BIG;
  const n = bigAbs(n0);
  let d = d0;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives++;
  }
  if (d !== 1n) return null;
  const scalePow = Math.max(twos, fives);
  if (scalePow === 0) return (neg ? '-' : '') + n.toString();
  const mult = 2n ** BigInt(scalePow - twos) * 5n ** BigInt(scalePow - fives);
  const scaled = (n * mult).toString().padStart(scalePow + 1, '0');
  const intPart = scaled.slice(0, -scalePow);
  const fracPart = scaled.slice(-scalePow);
  return `${neg ? '-' : ''}${intPart}.${fracPart}`;
}

export function formatLinearForm(a: Rational, b: Rational): string {
  const aZero = rIsZero(a);
  const bZero = rIsZero(b);
  if (aZero && bZero) return '0';
  if (aZero) return formatRational(b);

  let xPart = '';
  if (rEq(a, R_ONE)) xPart = 'x';
  else if (rEq(a, R_NEG_ONE)) xPart = '-x';
  else if (a.d === '1') xPart = `${a.n}x`;
  else xPart = `(${a.n}/${a.d})x`;

  if (bZero) return xPart;
  if (rIsNegative(b)) {
    return `${xPart} - ${formatRational(rAbs(b))}`;
  }
  return `${xPart} + ${formatRational(b)}`;
}
