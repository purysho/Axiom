import {
  R_ONE,
  R_ZERO,
  rAdd,
  rDiv,
  rIsZero,
  rMul,
  rNeg,
  rPow,
  rSub,
} from './rational';
import { err, ok, type Ast, type AstNode, type LinearForm, type MathError, type Rational, type Result, type SolutionSet } from './types';

/** Evaluate a constant AST node to an exact Rational. */
export function evaluateConstantNode(node: AstNode): Result<Rational, MathError> {
  switch (node.type) {
    case 'number':
      return ok(node.value);
    case 'variable':
      return err({ code: 'NONLINEAR', message: 'Cannot evaluate expression containing a variable as a constant.' });
    case 'unary': {
      const inner = evaluateConstantNode(node.operand);
      if (!inner.ok) return inner;
      return ok(node.op === '-' ? rNeg(inner.value) : inner.value);
    }
    case 'binary': {
      const l = evaluateConstantNode(node.left);
      if (!l.ok) return l;
      const r = evaluateConstantNode(node.right);
      if (!r.ok) return r;
      switch (node.op) {
        case '+':
          return rAdd(l.value, r.value);
        case '-':
          return rSub(l.value, r.value);
        case '*':
          return rMul(l.value, r.value);
        case '/':
          return rDiv(l.value, r.value);
        case '^':
          return rPow(l.value, r.value);
      }
    }
  }
}

/** Normalise a linear expression AST node into canonical form a*x + b. */
export function normaliseLinearNode(node: AstNode): Result<LinearForm, MathError> {
  switch (node.type) {
    case 'number':
      return ok({ a: R_ZERO, b: node.value });
    case 'variable':
      return ok({ a: R_ONE, b: R_ZERO });
    case 'unary': {
      const inner = normaliseLinearNode(node.operand);
      if (!inner.ok) return inner;
      if (node.op === '+') return inner;
      return ok({ a: rNeg(inner.value.a), b: rNeg(inner.value.b) });
    }
    case 'binary': {
      const lRes = normaliseLinearNode(node.left);
      if (!lRes.ok) return lRes;
      const rRes = normaliseLinearNode(node.right);
      if (!rRes.ok) return rRes;
      const l = lRes.value;
      const r = rRes.value;

      switch (node.op) {
        case '+': {
          const a = rAdd(l.a, r.a);
          if (!a.ok) return a;
          const b = rAdd(l.b, r.b);
          if (!b.ok) return b;
          return ok({ a: a.value, b: b.value });
        }
        case '-': {
          const a = rSub(l.a, r.a);
          if (!a.ok) return a;
          const b = rSub(l.b, r.b);
          if (!b.ok) return b;
          return ok({ a: a.value, b: b.value });
        }
        case '*': {
          const lConst = rIsZero(l.a);
          const rConst = rIsZero(r.a);
          if (lConst && rConst) {
            const b = rMul(l.b, r.b);
            if (!b.ok) return b;
            return ok({ a: R_ZERO, b: b.value });
          }
          if (lConst) {
            const a = rMul(l.b, r.a);
            if (!a.ok) return a;
            const b = rMul(l.b, r.b);
            if (!b.ok) return b;
            return ok({ a: a.value, b: b.value });
          }
          if (rConst) {
            const a = rMul(l.a, r.b);
            if (!a.ok) return a;
            const b = rMul(l.b, r.b);
            if (!b.ok) return b;
            return ok({ a: a.value, b: b.value });
          }
          return err({
            code: 'NONLINEAR',
            message: 'Nonlinear expressions (multiplying two x terms) are outside v1.0 linear scope.',
          });
        }
        case '/': {
          if (!rIsZero(r.a)) {
            return err({
              code: 'VARIABLE_DENOMINATOR',
              message: 'Division by an expression containing x is outside v1.0 linear scope.',
            });
          }
          if (rIsZero(r.b)) {
            return err({ code: 'DIVISION_BY_ZERO', message: 'Cannot divide by zero.' });
          }
          const a = rDiv(l.a, r.b);
          if (!a.ok) return a;
          const b = rDiv(l.b, r.b);
          if (!b.ok) return b;
          return ok({ a: a.value, b: b.value });
        }
        case '^': {
          if (!rIsZero(l.a) || !rIsZero(r.a)) {
            return err({
              code: 'NONLINEAR',
              message: 'Powers involving variable x are outside v1.0 linear scope.',
            });
          }
          const v = rPow(l.b, r.b);
          if (!v.ok) return v;
          return ok({ a: R_ZERO, b: v.value });
        }
      }
    }
  }
}

/** Solve a linear equation AST (left = right) into a canonical SolutionSet. */
export function solveLinearEquationAst(ast: Ast): Result<SolutionSet, MathError> {
  if (ast.kind !== 'equation') {
    return err({ code: 'UNKNOWN', message: 'Expected an equation.' });
  }
  const lRes = normaliseLinearNode(ast.left);
  if (!lRes.ok) return lRes;
  const rRes = normaliseLinearNode(ast.right);
  if (!rRes.ok) return rRes;

  const aRes = rSub(lRes.value.a, rRes.value.a);
  if (!aRes.ok) return aRes;
  const bRes = rSub(lRes.value.b, rRes.value.b);
  if (!bRes.ok) return bRes;

  const a = aRes.value;
  const b = bRes.value;

  if (rIsZero(a)) {
    return ok(rIsZero(b) ? { kind: 'all-real' } : { kind: 'none' });
  }
  const sol = rDiv(rNeg(b), a);
  if (!sol.ok) return sol;
  return ok({ kind: 'singleton', value: sol.value });
}

/** Substitute an exact rational for x and evaluate a linear or arithmetic AST. */
export function substituteAndEvaluate(node: AstNode, xValue: Rational): Result<Rational, MathError> {
  switch (node.type) {
    case 'number':
      return ok(node.value);
    case 'variable':
      return ok(xValue);
    case 'unary': {
      const inner = substituteAndEvaluate(node.operand, xValue);
      if (!inner.ok) return inner;
      return ok(node.op === '-' ? rNeg(inner.value) : inner.value);
    }
    case 'binary': {
      const l = substituteAndEvaluate(node.left, xValue);
      if (!l.ok) return l;
      const r = substituteAndEvaluate(node.right, xValue);
      if (!r.ok) return r;
      switch (node.op) {
        case '+':
          return rAdd(l.value, r.value);
        case '-':
          return rSub(l.value, r.value);
        case '*':
          return rMul(l.value, r.value);
        case '/':
          return rDiv(l.value, r.value);
        case '^':
          return rPow(l.value, r.value);
      }
    }
  }
}
