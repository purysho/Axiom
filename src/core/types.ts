export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

/** Canonical exact rational: d > 0, gcd(|n|, d) === 1, zero is 0/1. */
export type Rational = {
  readonly n: string; // BigInt decimal string
  readonly d: string; // BigInt positive decimal string
};

export type Verdict = 'valid' | 'invalid' | 'unknown' | 'syntax-error';

export type Check = {
  verdict: Verdict;
  reasonCode: string;
  evidence: string[];
  /** Human-readable explanation suitable for students/teachers. */
  message: string;
};

export type Domain = {
  kind: 'rational' | 'linear-real';
  exclusions: Rational[];
};

export type ParseError = {
  code:
    | 'EMPTY_INPUT'
    | 'TOO_LONG'
    | 'UNEXPECTED_CHAR'
    | 'UNEXPECTED_TOKEN'
    | 'UNMATCHED_PAREN'
    | 'AMBIGUOUS_IMPLICIT_MULT'
    | 'NESTING_LIMIT'
    | 'NODE_LIMIT'
    | 'LITERAL_TOO_LARGE'
    | 'MULTIPLE_EQUALS'
    | 'UNSUPPORTED_VARIABLE';
  message: string;
  position?: number;
};

export type AstNode =
  | { type: 'number'; raw: string; value: Rational }
  | { type: 'variable'; name: 'x' }
  | { type: 'unary'; op: '+' | '-'; operand: AstNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode };

export type Ast =
  | { kind: 'expression'; root: AstNode; raw: string; nodeCount: number }
  | { kind: 'equation'; left: AstNode; right: AstNode; raw: string; nodeCount: number };

/** Linear expression in exact canonical form: a*x + b */
export type LinearForm = {
  a: Rational;
  b: Rational;
};

export type SolutionSet =
  | { kind: 'singleton'; value: Rational }
  | { kind: 'all-real' }
  | { kind: 'none' };

export type MathError = {
  code: 'DIVISION_BY_ZERO' | 'OVER_BIT_LIMIT' | 'UNSUPPORTED_EXPONENT' | 'NONLINEAR' | 'VARIABLE_DENOMINATOR' | 'UNKNOWN';
  message: string;
};

export const RATIONAL_DOMAIN: Domain = { kind: 'rational', exclusions: [] };
export const LINEAR_DOMAIN: Domain = { kind: 'linear-real', exclusions: [] };

export const LIMITS = {
  MAX_INPUT_LENGTH: 512,
  MAX_AST_NODES: 256,
  MAX_NESTING: 32,
  MAX_INTEGER_DIGITS: 100,
  MAX_BIT_LENGTH: 4096,
  MAX_EXPONENT_ABS: 12,
} as const;
