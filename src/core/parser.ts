import { fromDecimalString } from './rational';
import { err, LIMITS, ok, type Ast, type AstNode, type ParseError, type Result } from './types';

type Token =
  | { type: 'number'; raw: string; pos: number }
  | { type: 'ident'; raw: string; pos: number }
  | { type: 'op'; raw: '+' | '-' | '*' | '/' | '^'; pos: number }
  | { type: 'lparen'; pos: number }
  | { type: 'rparen'; pos: number }
  | { type: 'eof'; pos: number };

/** Normalise supported Unicode mathematical symbols safely without altering meaning. */
export function normaliseMathInput(raw: string): string {
  return raw
    .replace(/\u2212|\u2013|\u2014/g, '-') // minus / en-dash / em-dash
    .replace(/\u00d7|\u00b7|\u22c5/g, '*') // × · ⋅
    .replace(/\u00f7/g, '/') // ÷
    .replace(/\u00b2/g, '^2') // ²
    .replace(/\u00b3/g, '^3') // ³
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenise(input: string): Result<Token[], ParseError> {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < input.length && /[0-9]/.test(input[i + 1]))) {
      const start = i;
      let hasDot = false;
      while (i < input.length && (/[0-9]/.test(input[i]) || (!hasDot && input[i] === '.'))) {
        if (input[i] === '.') hasDot = true;
        i++;
      }
      const raw = input.slice(start, i);
      if (raw.replace('.', '').length > LIMITS.MAX_INTEGER_DIGITS) {
        return err({
          code: 'LITERAL_TOO_LARGE',
          message: `Number literal exceeds ${LIMITS.MAX_INTEGER_DIGITS} digits.`,
          position: start,
        });
      }
      if (i < input.length && input[i] === '.') {
        return err({
          code: 'UNEXPECTED_CHAR',
          message: 'Invalid decimal number format.',
          position: i,
        });
      }
      tokens.push({ type: 'number', raw, pos: start });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < input.length && /[a-zA-Z]/.test(input[i])) i++;
      const word = input.slice(start, i);
      if (word.toLowerCase() !== 'x') {
        return err({
          code: 'UNSUPPORTED_VARIABLE',
          message: `Only single variable "x" is supported right now (found "${word}").`,
          position: start,
        });
      }
      tokens.push({ type: 'ident', raw: 'x', pos: start });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', raw: ch, pos: i });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', pos: i });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', pos: i });
      i++;
      continue;
    }
    if (ch === ',') {
      return err({
        code: 'UNEXPECTED_CHAR',
        message: 'Do not use commas as thousands separators or decimal points (use "." for decimals).',
        position: i,
      });
    }

    return err({
      code: 'UNEXPECTED_CHAR',
      message: `Unexpected character "${ch}" in expression.`,
      position: i,
    });
  }

  tokens.push({ type: 'eof', pos: input.length });
  return ok(tokens);
}

/**
 * Recursive descent parser with explicit precedence:
 *   expr    := addSub EOF
 *   addSub  := mulDiv ( ('+' | '-') mulDiv )*
 *   mulDiv  := unary  ( ('*' | '/') unary  | implicitMul )*
 *   unary   := ('+' | '-') unary | power
 *   power   := primary ( '^' unary )?   // so -2^2 === -(2^2)
 *   primary := NUMBER | 'x' | '(' addSub ')'
 */
function parseExpressionTokens(tokens: Token[]): Result<{ root: AstNode; nodeCount: number }, ParseError> {
  let idx = 0;
  let nodeCount = 0;
  let depth = 0;

  const peek = (): Token => tokens[idx] ?? tokens[tokens.length - 1];
  const consume = (): Token => {
    const t = peek();
    idx++;
    return t;
  };
  const bumpNode = (): Result<void, ParseError> => {
    nodeCount++;
    if (nodeCount > LIMITS.MAX_AST_NODES) {
      return err({
        code: 'NODE_LIMIT',
        message: `Expression is too complex (max ${LIMITS.MAX_AST_NODES} nodes).`,
      });
    }
    return ok(undefined);
  };

  const isImplicitNext = (tok: Token): boolean =>
    tok.type === 'ident' || tok.type === 'lparen';

  function parseAddSub(): Result<AstNode, ParseError> {
    let leftRes = parseMulDiv();
    if (!leftRes.ok) return leftRes;
    let left = leftRes.value;

    while (peek().type === 'op' && ((peek() as { raw: string }).raw === '+' || (peek() as { raw: string }).raw === '-')) {
      const opTok = consume() as { type: 'op'; raw: '+' | '-' };
      const rightRes = parseMulDiv();
      if (!rightRes.ok) return rightRes;
      const b = bumpNode();
      if (!b.ok) return b;
      left = { type: 'binary', op: opTok.raw, left, right: rightRes.value };
    }
    return ok(left);
  }

  function parseMulDiv(): Result<AstNode, ParseError> {
    let leftRes = parseUnary();
    if (!leftRes.ok) return leftRes;
    let left = leftRes.value;

    while (true) {
      const t = peek();
      if (t.type === 'op' && (t.raw === '*' || t.raw === '/')) {
        const opTok = consume() as { type: 'op'; raw: '*' | '/' };
        const rightRes = parseUnary();
        if (!rightRes.ok) return rightRes;
        const b = bumpNode();
        if (!b.ok) return b;
        left = { type: 'binary', op: opTok.raw, left, right: rightRes.value };

        // Reject ambiguous implicit multiplication after division, e.g. 1/2x
        const after = peek();
        if (opTok.raw === '/' && isImplicitNext(after)) {
          return err({
            code: 'AMBIGUOUS_IMPLICIT_MULT',
            message: 'Ambiguous expression like "1/2x". Please use parentheses: "(1/2)x" or "1/(2x)".',
            position: after.pos,
          });
        }
        continue;
      }

      // Permitted implicit multiplication: 3x, 2(x+1), (x+1)(x+2), x(x+1)
      if (
        (t.type === 'ident' || t.type === 'lparen') &&
        (left.type === 'number' || left.type === 'variable' || left.type === 'binary' || left.type === 'unary')
      ) {
        const rightRes = parsePower();
        if (!rightRes.ok) return rightRes;
        const b = bumpNode();
        if (!b.ok) return b;
        left = { type: 'binary', op: '*', left, right: rightRes.value };
        continue;
      }
      break;
    }

    return ok(left);
  }

  function parseUnary(): Result<AstNode, ParseError> {
    const t = peek();
    if (t.type === 'op' && (t.raw === '+' || t.raw === '-')) {
      const opTok = consume() as { type: 'op'; raw: '+' | '-' };
      depth++;
      if (depth > LIMITS.MAX_NESTING) {
        return err({ code: 'NESTING_LIMIT', message: `Nesting exceeds ${LIMITS.MAX_NESTING} levels.` });
      }
      const operandRes = parseUnary();
      depth--;
      if (!operandRes.ok) return operandRes;
      const b = bumpNode();
      if (!b.ok) return b;
      return ok({ type: 'unary', op: opTok.raw, operand: operandRes.value });
    }
    return parsePower();
  }

  function parsePower(): Result<AstNode, ParseError> {
    const baseRes = parsePrimary();
    if (!baseRes.ok) return baseRes;
    const t = peek();
    if (t.type === 'op' && t.raw === '^') {
      consume();
      const expRes = parseUnary();
      if (!expRes.ok) return expRes;
      const b = bumpNode();
      if (!b.ok) return b;
      return ok({ type: 'binary', op: '^', left: baseRes.value, right: expRes.value });
    }
    return baseRes;
  }

  function parsePrimary(): Result<AstNode, ParseError> {
    const t = peek();
    if (t.type === 'number') {
      consume();
      const rat = fromDecimalString(t.raw);
      if (!rat.ok) {
        return err({ code: 'LITERAL_TOO_LARGE', message: rat.error.message, position: t.pos });
      }
      const b = bumpNode();
      if (!b.ok) return b;
      return ok({ type: 'number', raw: t.raw, value: rat.value });
    }
    if (t.type === 'ident') {
      consume();
      const b = bumpNode();
      if (!b.ok) return b;
      return ok({ type: 'variable', name: 'x' });
    }
    if (t.type === 'lparen') {
      consume();
      depth++;
      if (depth > LIMITS.MAX_NESTING) {
        return err({ code: 'NESTING_LIMIT', message: `Nesting exceeds ${LIMITS.MAX_NESTING} levels.`, position: t.pos });
      }
      const inner = parseAddSub();
      depth--;
      if (!inner.ok) return inner;
      if (peek().type !== 'rparen') {
        return err({ code: 'UNMATCHED_PAREN', message: 'Missing closing parenthesis ")".', position: peek().pos });
      }
      consume();
      return inner;
    }
    if (t.type === 'rparen') {
      return err({ code: 'UNMATCHED_PAREN', message: 'Unexpected closing parenthesis ")".', position: t.pos });
    }
    return err({
      code: 'UNEXPECTED_TOKEN',
      message: t.type === 'eof' ? 'Expression ended unexpectedly.' : `Unexpected token near "${(t as { raw?: string }).raw ?? ''}".`,
      position: t.pos,
    });
  }

  const rootRes = parseAddSub();
  if (!rootRes.ok) return rootRes;
  if (peek().type !== 'eof') {
    const t = peek();
    return err({
      code: t.type === 'rparen' ? 'UNMATCHED_PAREN' : 'UNEXPECTED_TOKEN',
      message:
        t.type === 'rparen'
          ? 'Extra closing parenthesis ")".'
          : `Unexpected input after expression near position ${t.pos + 1}.`,
      position: t.pos,
    });
  }

  return ok({ root: rootRes.value, nodeCount });
}

/** Parse a mathematical expression or single-variable equation into a validated AST. */
export function parseMath(rawInput: string): Result<Ast, ParseError> {
  if (rawInput.length > LIMITS.MAX_INPUT_LENGTH) {
    return err({
      code: 'TOO_LONG',
      message: `Input exceeds ${LIMITS.MAX_INPUT_LENGTH} characters.`,
    });
  }
  const normalised = normaliseMathInput(rawInput);
  if (!normalised) {
    return err({ code: 'EMPTY_INPUT', message: 'Enter a mathematical expression or equation.' });
  }

  // Strip optional leading "x =" check still works as an equation
  const eqParts = normalised.split('=');
  if (eqParts.length > 2) {
    return err({
      code: 'MULTIPLE_EQUALS',
      message: 'Enter a single equation with one "=" sign.',
    });
  }

  if (eqParts.length === 2) {
    const leftStr = eqParts[0].trim();
    const rightStr = eqParts[1].trim();
    if (!leftStr || !rightStr) {
      return err({
        code: 'UNEXPECTED_TOKEN',
        message: 'Both sides of the "=" sign need an expression.',
      });
    }
    const lt = tokenise(leftStr);
    if (!lt.ok) return lt;
    const rt = tokenise(rightStr);
    if (!rt.ok) return rt;
    const lp = parseExpressionTokens(lt.value);
    if (!lp.ok) return lp;
    const rp = parseExpressionTokens(rt.value);
    if (!rp.ok) return rp;
    const total = lp.value.nodeCount + rp.value.nodeCount;
    if (total > LIMITS.MAX_AST_NODES) {
      return err({ code: 'NODE_LIMIT', message: `Equation exceeds ${LIMITS.MAX_AST_NODES} nodes.` });
    }
    return ok({
      kind: 'equation',
      left: lp.value.root,
      right: rp.value.root,
      raw: normalised,
      nodeCount: total,
    });
  }

  const tokens = tokenise(normalised);
  if (!tokens.ok) return tokens;
  const parsed = parseExpressionTokens(tokens.value);
  if (!parsed.ok) return parsed;
  return ok({
    kind: 'expression',
    root: parsed.value.root,
    raw: normalised,
    nodeCount: parsed.value.nodeCount,
  });
}

/** Check if an AST node represents a literal unreduced fraction p/q (e.g., 6/8 or 3/7). */
export function extractLiteralFraction(node: AstNode): { num: bigint; den: bigint } | null {
  if (
    node.type === 'binary' &&
    node.op === '/' &&
    node.left.type === 'number' &&
    node.right.type === 'number' &&
    node.left.value.d === '1' &&
    node.right.value.d === '1'
  ) {
    return { num: BigInt(node.left.value.n), den: BigInt(node.right.value.n) };
  }
  if (node.type === 'unary' && node.op === '-') {
    const inner = extractLiteralFraction(node.operand);
    if (inner) return { num: -inner.num, den: inner.den };
  }
  return null;
}

export function nodeContainsVariable(node: AstNode): boolean {
  switch (node.type) {
    case 'number':
      return false;
    case 'variable':
      return true;
    case 'unary':
      return nodeContainsVariable(node.operand);
    case 'binary':
      return nodeContainsVariable(node.left) || nodeContainsVariable(node.right);
  }
}
