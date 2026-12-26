import { normaliseLinearNode, solveLinearEquationAst } from '../core/normalise';
import { parseMath } from '../core/parser';
import {
  formatLinearForm,
  formatRational,
  rAdd,
  rDiv,
  rIsNegative,
  rIsZero,
  rMul,
  rSub,
} from '../core/rational';
import { err, ok, type LinearForm, type Rational, type Result } from '../core/types';

export type BalanceOpKind = 'add' | 'sub' | 'mul' | 'div' | 'simplify';

export type BalanceHistoryEntry = {
  opLabel: string;
  equation: string;
  left: LinearForm;
  right: LinearForm;
};

export type BalanceState = {
  initialEquation: string;
  left: LinearForm;
  right: LinearForm;
  history: BalanceHistoryEntry[];
  solvedValue: Rational | null;
  /** Physical beam weights are only used for non-negative values (§8). */
  usePhysicalWeights: boolean;
};

export function createBalanceState(equationStr: string): Result<BalanceState, string> {
  const parsed = parseMath(equationStr);
  if (!parsed.ok || parsed.value.kind !== 'equation') {
    return err('Balance requires a valid single-variable linear equation (e.g. 4(x + 3) = 28).');
  }
  const l = normaliseLinearNode(parsed.value.left);
  const r = normaliseLinearNode(parsed.value.right);
  if (!l.ok || !r.ok) {
    return err('This equation is outside the supported linear balance domain.');
  }
  const usePhysicalWeights =
    !rIsNegative(l.value.a) &&
    !rIsNegative(l.value.b) &&
    !rIsNegative(r.value.a) &&
    !rIsNegative(r.value.b);

  const sol = solveLinearEquationAst(parsed.value);
  const solvedValue =
    sol.ok && sol.value.kind === 'singleton' && rIsZero(rSub(l.value.a, r.value.a).ok ? l.value.a : { n: '1', d: '1' })
      ? null
      : null;

  const eqText = `${formatLinearForm(l.value.a, l.value.b)} = ${formatLinearForm(r.value.a, r.value.b)}`;
  return ok({
    initialEquation: equationStr,
    left: l.value,
    right: r.value,
    history: [{ opLabel: 'Start', equation: eqText, left: l.value, right: r.value }],
    solvedValue,
    usePhysicalWeights,
  });
}

function isSolvedForm(left: LinearForm, right: LinearForm): Rational | null {
  if (left.a.n === '1' && left.a.d === '1' && rIsZero(left.b) && rIsZero(right.a)) {
    return right.b;
  }
  if (right.a.n === '1' && right.a.d === '1' && rIsZero(right.b) && rIsZero(left.a)) {
    return left.b;
  }
  return null;
}

export function applyBalanceOp(
  state: BalanceState,
  op: BalanceOpKind,
  rawOperand: string,
): Result<BalanceState, string> {
  if (op === 'simplify') {
    const eqText = `${formatLinearForm(state.left.a, state.left.b)} = ${formatLinearForm(state.right.a, state.right.b)}`;
    return ok({
      ...state,
      solvedValue: isSolvedForm(state.left, state.right),
      history: [...state.history, { opLabel: 'Simplify both sides', equation: eqText, left: state.left, right: state.right }],
    });
  }

  const parsed = parseMath(rawOperand);
  if (!parsed.ok || parsed.value.kind !== 'expression') {
    return err('Enter a valid number (for example 3, -2, or 1/2).');
  }
  const norm = normaliseLinearNode(parsed.value.root);
  if (!norm.ok || !rIsZero(norm.value.a)) {
    return err('Balance operations must use a rational number (no x term) to preserve safe equivalence.');
  }
  const k = norm.value.b;

  if ((op === 'mul' || op === 'div') && rIsZero(k)) {
    return err(
      op === 'div'
        ? 'Division by zero is undefined and breaks the equation.'
        : 'Multiplying both sides by zero yields 0 = 0 and loses the solution. Choose a nonzero number.',
    );
  }

  let newLeft: LinearForm;
  let newRight: LinearForm;
  let opLabel = '';

  if (op === 'add') {
    const lb = rAdd(state.left.b, k);
    const rb = rAdd(state.right.b, k);
    if (!lb.ok || !rb.ok) return err('Number exceeded safe arithmetic limits.');
    newLeft = { a: state.left.a, b: lb.value };
    newRight = { a: state.right.a, b: rb.value };
    opLabel = `Add ${formatRational(k)} to both sides`;
  } else if (op === 'sub') {
    const lb = rSub(state.left.b, k);
    const rb = rSub(state.right.b, k);
    if (!lb.ok || !rb.ok) return err('Number exceeded safe arithmetic limits.');
    newLeft = { a: state.left.a, b: lb.value };
    newRight = { a: state.right.a, b: rb.value };
    opLabel = `Subtract ${formatRational(k)} from both sides`;
  } else if (op === 'mul') {
    const la = rMul(state.left.a, k);
    const lb = rMul(state.left.b, k);
    const ra = rMul(state.right.a, k);
    const rb = rMul(state.right.b, k);
    if (!la.ok || !lb.ok || !ra.ok || !rb.ok) return err('Number exceeded safe arithmetic limits.');
    newLeft = { a: la.value, b: lb.value };
    newRight = { a: ra.value, b: rb.value };
    opLabel = `Multiply both sides by ${formatRational(k)}`;
  } else {
    const la = rDiv(state.left.a, k);
    const lb = rDiv(state.left.b, k);
    const ra = rDiv(state.right.a, k);
    const rb = rDiv(state.right.b, k);
    if (!la.ok || !lb.ok || !ra.ok || !rb.ok) return err('Number exceeded safe arithmetic limits.');
    newLeft = { a: la.value, b: lb.value };
    newRight = { a: ra.value, b: rb.value };
    opLabel = `Divide both sides by ${formatRational(k)}`;
  }

  const eqText = `${formatLinearForm(newLeft.a, newLeft.b)} = ${formatLinearForm(newRight.a, newRight.b)}`;
  const usePhysicalWeights =
    !rIsNegative(newLeft.a) &&
    !rIsNegative(newLeft.b) &&
    !rIsNegative(newRight.a) &&
    !rIsNegative(newRight.b);

  return ok({
    ...state,
    left: newLeft,
    right: newRight,
    solvedValue: isSolvedForm(newLeft, newRight),
    usePhysicalWeights,
    history: [...state.history, { opLabel, equation: eqText, left: newLeft, right: newRight }],
  });
}

export function undoBalanceOp(state: BalanceState): BalanceState {
  if (state.history.length <= 1) return state;
  const trimmed = state.history.slice(0, -1);
  const last = trimmed[trimmed.length - 1];
  return {
    ...state,
    left: last.left,
    right: last.right,
    solvedValue: isSolvedForm(last.left, last.right),
    usePhysicalWeights:
      !rIsNegative(last.left.a) &&
      !rIsNegative(last.left.b) &&
      !rIsNegative(last.right.a) &&
      !rIsNegative(last.right.b),
    history: trimmed,
  };
}
