import React, { useEffect, useMemo, useState } from 'react';
import { type Exercise } from '../../content/schemas';
import { bigGcd, formatLinearForm, formatRational, makeRational, rToNumber } from '../../core/rational';
import { applyBalanceOp, createBalanceState, undoBalanceOp, type BalanceState } from '../../engines/balance';
import { buildCoordinateTable, computeExactIntersection, describeLineAccessible } from '../../engines/plot';
import { validateProofOrder, type ProofCheckResult } from '../../engines/proof';

export const FractionStrips: React.FC<{
  aNum: number;
  aDen: number;
  bNum: number;
  bDen: number;
}> = ({ aNum, aDen, bNum, bDen }) => {
  const [showCommon, setShowCommon] = useState(true);
  const commonDen = Number((BigInt(aDen) * BigInt(bDen)) / bigGcd(BigInt(aDen), BigInt(bDen)));
  const aScaled = aNum * (commonDen / aDen);
  const bScaled = bNum * (commonDen / bDen);

  const renderBar = (num: number, den: number, color: string, label: string) => (
    <div style={{ marginBottom: '0.55rem' }}>
      <div className="row-between small" style={{ marginBottom: '0.2rem' }}>
        <strong>{label}</strong>
        <span className="muted">
          {num} of {den} equal pieces
        </span>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${den}, 1fr)`,
          gap: '2px',
          background: '#D6D0C2',
          padding: '2px',
          borderRadius: '6px',
        }}
        role="img"
        aria-label={`${label}: ${num} shaded out of ${den} equal parts`}
      >
        {Array.from({ length: den }).map((_, i) => (
          <div
            key={i}
            style={{
              height: '26px',
              borderRadius: '3px',
              background: i < num ? color : '#FFFFFF',
            }}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="viz-box">
      <div className="row-between" style={{ marginBottom: '0.6rem' }}>
        <strong>Equal-sized fraction strips</strong>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setShowCommon((v) => !v)}
        >
          {showCommon ? 'Show original parts' : `Split into ${commonDen}ths`}
        </button>
      </div>
      {!showCommon ? (
        <>
          {renderBar(aNum, aDen, '#187D78', `${aNum}/${aDen}`)}
          {renderBar(bNum, bDen, '#E9B44C', `${bNum}/${bDen}`)}
        </>
      ) : (
        <>
          {renderBar(aScaled, commonDen, '#187D78', `${aNum}/${aDen} = ${aScaled}/${commonDen}`)}
          {renderBar(bScaled, commonDen, '#E9B44C', `${bNum}/${bDen} = ${bScaled}/${commonDen}`)}
        </>
      )}
      <p className="small muted" style={{ margin: '0.4rem 0 0' }}>
        Both wholes have the exact same length. Partitioning into {commonDen}ths makes every piece equal in size so you can combine the shaded parts accurately.
      </p>
    </div>
  );
};

export const NumberLineVisual: React.FC<{ start: number; jump: number }> = ({ start, jump }) => {
  const end = start + jump;
  const min = Math.min(-4, start, end) - 1;
  const max = Math.max(8, start, end) + 1;
  const span = max - min;
  const xOf = (n: number) => 24 + ((n - min) / span) * 352;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <div className="viz-box">
      <strong>Signed number line</strong>
      <svg
        viewBox="0 0 400 108"
        style={{ width: '100%', height: 'auto', marginTop: '0.4rem' }}
        role="img"
        aria-label={`Number line starting at ${start}, moving ${jump} units right to ${end}`}
      >
        <line x1="16" y1="70" x2="384" y2="70" stroke="#173047" strokeWidth="2.5" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1="64" x2={xOf(t)} y2="76" stroke="#173047" strokeWidth={t === 0 ? 2.5 : 1.5} />
            <text x={xOf(t)} y="94" textAnchor="middle" fontSize="11" fill="#173047" fontWeight={t === start || t === end ? '700' : '400'}>
              {t}
            </text>
          </g>
        ))}
        <path
          d={`M ${xOf(start)} 62 Q ${(xOf(start) + xOf(end)) / 2} 14 ${xOf(end)} 62`}
          fill="none"
          stroke="#187D78"
          strokeWidth="3"
        />
        <circle cx={xOf(start)} cy="70" r="5" fill="#173047" />
        <circle cx={xOf(end)} cy="70" r="6" fill="#E9B44C" stroke="#173047" strokeWidth="2" />
        <text x={(xOf(start) + xOf(end)) / 2} y="24" textAnchor="middle" fontSize="12" fontWeight="700" fill="#187D78">
          +{jump} (removing −{jump})
        </text>
      </svg>
      <p className="small muted" style={{ margin: '0.2rem 0 0' }}>
        Start at {start}. Subtracting −{jump} removes {jump} steps left, which lands at {end}.
      </p>
    </div>
  );
};

export const AreaModelVisual: React.FC<{
  mode: 'expand' | 'decimal';
  k?: number;
  c?: number;
  aTenths?: number;
  bTenths?: number;
}> = ({ mode, k = 4, c = 3, aTenths = 4, bTenths = 3 }) => {
  if (mode === 'expand') {
    const absC = Math.abs(c);
    const sign = c >= 0 ? '+' : '−';
    return (
      <div className="viz-box">
        <strong>Distributive area model</strong>
        <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr 1fr', gap: '4px', marginTop: '0.6rem', alignItems: 'stretch' }}>
          <div style={{ display: 'grid', placeItems: 'center', fontFamily: 'var(--font-math)', fontWeight: 700 }}>{k}</div>
          <div style={{ background: '#E5F3F2', border: '2px solid #187D78', borderRadius: '6px', padding: '0.85rem', textAlign: 'center' }}>
            <div className="small muted">× x</div>
            <strong style={{ fontFamily: 'var(--font-math)', fontSize: '1.15rem' }}>{k}x</strong>
          </div>
          <div style={{ background: '#FBF1D9', border: '2px solid #E9B44C', borderRadius: '6px', padding: '0.85rem', textAlign: 'center' }}>
            <div className="small muted">× ({sign}{absC})</div>
            <strong style={{ fontFamily: 'var(--font-math)', fontSize: '1.15rem' }}>{k * c}</strong>
          </div>
        </div>
        <p className="small muted" style={{ margin: '0.5rem 0 0' }}>
          Total area = {k}x {k * c >= 0 ? `+ ${k * c}` : `− ${Math.abs(k * c)}`}. Both rectangles must be multiplied by {k}.
        </p>
      </div>
    );
  }
  return (
    <div className="viz-box">
      <strong>Decimal 10 × 10 area model</strong>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(10, 1fr)',
          gap: '1px',
          background: '#D6D0C2',
          padding: '1px',
          maxWidth: '220px',
          marginTop: '0.5rem',
        }}
        role="img"
        aria-label={`${aTenths} tenths by ${bTenths} tenths equals ${aTenths * bTenths} hundredths`}
      >
        {Array.from({ length: 100 }).map((_, idx) => {
          const row = Math.floor(idx / 10);
          const col = idx % 10;
          const inA = row < aTenths;
          const inB = col < bTenths;
          let bg = '#fff';
          if (inA && inB) bg = '#187D78';
          else if (inA) bg = '#D5EBE9';
          else if (inB) bg = '#FBF1D9';
          return <div key={idx} style={{ aspectRatio: '1', background: bg }} />;
        })}
      </div>
      <p className="small muted" style={{ margin: '0.5rem 0 0' }}>
        Overlap is {aTenths * bTenths} out of 100 small squares = <strong>0.{String(aTenths * bTenths).padStart(2, '0')}</strong>.
      </p>
    </div>
  );
};

export const BalancePanel: React.FC<{ initialEquation: string }> = ({ initialEquation }) => {
  const [state, setState] = useState<BalanceState | null>(null);
  const [operand, setOperand] = useState('4');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = createBalanceState(initialEquation);
    if (init.ok) {
      setState(init.value);
      setError(null);
    } else {
      setState(null);
      setError(init.error);
    }
  }, [initialEquation]);

  if (!state) {
    return (
      <div className="viz-box">
        <strong>Balance workspace</strong>
        <p className="small muted">{error ?? 'Select a linear equation objective to use the Balance workspace.'}</p>
      </div>
    );
  }

  const runOp = (op: 'add' | 'sub' | 'mul' | 'div' | 'simplify') => {
    const res = applyBalanceOp(state, op, operand);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setState(res.value);
  };

  return (
    <div className="viz-box">
      <div className="row-between" style={{ marginBottom: '0.5rem' }}>
        <strong>Balance both sides</strong>
        <span className={`badge ${state.usePhysicalWeights ? 'badge-teal' : 'badge-amber'}`}>
          {state.usePhysicalWeights ? 'Non-negative balance' : 'Signed-tile symbolic mode'}
        </span>
      </div>

      <div className="balance-beam-wrap" aria-live="polite">
        <div className="balance-pan">{formatLinearForm(state.left.a, state.left.b)}</div>
        <strong style={{ fontSize: '1.4rem', fontFamily: 'var(--font-math)' }}>=</strong>
        <div className="balance-pan">{formatLinearForm(state.right.a, state.right.b)}</div>
      </div>

      {state.solvedValue && (
        <div className="feedback feedback-valid small" style={{ marginBottom: '0.6rem' }}>
          Solved! x = <strong>{formatRational(state.solvedValue)}</strong>. Check by substituting back into {state.initialEquation}.
        </div>
      )}

      <div className="row" style={{ marginBottom: '0.5rem' }}>
        <label htmlFor="bal-operand" className="small" style={{ fontWeight: 600 }}>Value:</label>
        <input
          id="bal-operand"
          className="input math-input"
          style={{ width: '92px', minHeight: '38px' }}
          value={operand}
          onChange={(e) => setOperand(e.target.value)}
        />
        <button type="button" className="btn btn-sm btn-primary" onClick={() => runOp('div')}>÷ both</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => runOp('sub')}>− both</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => runOp('add')}>+ both</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => runOp('mul')}>× both</button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => {
            setError(null);
            setState(undoBalanceOp(state));
          }}
          disabled={state.history.length <= 1}
        >
          Undo
        </button>
      </div>

      {error && (
        <div className="feedback feedback-syntax small" role="alert" style={{ marginBottom: '0.5rem' }}>
          {error}
        </div>
      )}

      <details open style={{ marginTop: '0.4rem' }}>
        <summary className="small" style={{ fontWeight: 600, cursor: 'pointer' }}>
          Operation log ({state.history.length} steps)
        </summary>
        <ol className="small" style={{ paddingLeft: '1.25rem', margin: '0.35rem 0 0' }}>
          {state.history.map((h, i) => (
            <li key={i}>
              <code style={{ fontFamily: 'var(--font-math)', fontWeight: 700 }}>{h.equation}</code> — {h.opLabel}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
};

export const PlotPanel: React.FC<{
  initialM1?: number;
  initialC1?: number;
  initialC2?: number;
}> = ({ initialM1 = 3, initialC1 = 6, initialC2 = 21 }) => {
  const [m1, setM1] = useState(initialM1);
  const [c1, setC1] = useState(initialC1);
  const [m2, setM2] = useState(0);
  const [c2, setC2] = useState(initialC2);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setM1(initialM1);
    setC1(initialC1);
    setM2(0);
    setC2(initialC2);
  }, [initialM1, initialC1, initialC2]);

  const l1 = useMemo(() => ({ m: makeRational(m1), c: makeRational(c1) }), [m1, c1]);
  const l2 = useMemo(() => ({ m: makeRational(m2), c: makeRational(c2) }), [m2, c2]);
  const intersection = useMemo(() => computeExactIntersection(l1, l2), [l1, l2]);

  const xMax = Math.max(6, Math.ceil(8 / zoom));
  const yMax = Math.max(12, Math.ceil(Math.max(25, Math.abs(c2) + 6) / zoom));
  const xMin = -2;
  const yMin = -4;

  const sx = (x: number) => 38 + ((x - xMin) / (xMax - xMin)) * 310;
  const sy = (y: number) => 228 - ((y - yMin) / (yMax - yMin)) * 204;

  const tableRows = useMemo(
    () => buildCoordinateTable(l1, l2, [0, 1, 2, 3, 4, 5, 6]),
    [l1, l2],
  );

  return (
    <div className="viz-box">
      <div className="row-between" style={{ marginBottom: '0.45rem' }}>
        <strong>Linear plot & exact intersection</strong>
        <div className="row">
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setZoom((z) => Math.min(2, z + 0.25))}>Zoom +</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setZoom(1)}>Reset</button>
        </div>
      </div>

      <svg
        viewBox="0 0 368 256"
        style={{ width: '100%', height: 'auto', background: '#fff', border: '1px solid #D6D0C2', borderRadius: '6px' }}
        role="img"
        aria-label={`${describeLineAccessible(l1)} ${describeLineAccessible(l2)} ${intersection.description}`}
      >
        {/* Grid */}
        {[0, 2, 4, 6].filter((x) => x <= xMax).map((x) => (
          <g key={`gx-${x}`}>
            <line x1={sx(x)} y1={sy(yMin)} x2={sx(x)} y2={sy(yMax)} stroke="#ECE8DC" strokeWidth="1" />
            <text x={sx(x)} y={sy(0) + 14} textAnchor="middle" fontSize="10" fill="#4A5F72">{x}</text>
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25].filter((y) => y <= yMax).map((y) => (
          <g key={`gy-${y}`}>
            <line x1={sx(xMin)} y1={sy(y)} x2={sx(xMax)} y2={sy(y)} stroke="#ECE8DC" strokeWidth="1" />
            <text x={sx(0) - 6} y={sy(y) + 3} textAnchor="end" fontSize="10" fill="#4A5F72">{y}</text>
          </g>
        ))}
        {/* Axes */}
        <line x1={sx(xMin)} y1={sy(0)} x2={sx(xMax)} y2={sy(0)} stroke="#173047" strokeWidth="2" />
        <line x1={sx(0)} y1={sy(yMin)} x2={sx(0)} y2={sy(yMax)} stroke="#173047" strokeWidth="2" />
        {/* Line 1 */}
        <line
          x1={sx(xMin)}
          y1={sy(m1 * xMin + c1)}
          x2={sx(xMax)}
          y2={sy(m1 * xMax + c1)}
          stroke="#187D78"
          strokeWidth="3"
        />
        {/* Line 2 */}
        <line
          x1={sx(xMin)}
          y1={sy(m2 * xMin + c2)}
          x2={sx(xMax)}
          y2={sy(m2 * xMax + c2)}
          stroke="#E9B44C"
          strokeWidth="3"
          strokeDasharray="6 3"
        />
        {intersection.kind === 'point' && (
          <g>
            <circle cx={sx(rToNumber(intersection.x))} cy={sy(rToNumber(intersection.y))} r="6" fill="#173047" stroke="#E9B44C" strokeWidth="2.5" />
            <text
              x={sx(rToNumber(intersection.x)) + 8}
              y={sy(rToNumber(intersection.y)) - 8}
              fontSize="11"
              fontWeight="700"
              fill="#173047"
            >
              ({formatRational(intersection.x)}, {formatRational(intersection.y)})
            </text>
          </g>
        )}
      </svg>

      <div className="feedback feedback-valid small" style={{ marginTop: '0.5rem' }}>
        {intersection.description}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem', marginTop: '0.55rem' }}>
        <label className="small">m₁
          <input type="number" className="input" style={{ minHeight: '34px', padding: '0.25rem' }} value={m1} onChange={(e) => setM1(Number(e.target.value) || 0)} />
        </label>
        <label className="small">c₁
          <input type="number" className="input" style={{ minHeight: '34px', padding: '0.25rem' }} value={c1} onChange={(e) => setC1(Number(e.target.value) || 0)} />
        </label>
        <label className="small">m₂
          <input type="number" className="input" style={{ minHeight: '34px', padding: '0.25rem' }} value={m2} onChange={(e) => setM2(Number(e.target.value) || 0)} />
        </label>
        <label className="small">c₂
          <input type="number" className="input" style={{ minHeight: '34px', padding: '0.25rem' }} value={c2} onChange={(e) => setC2(Number(e.target.value) || 0)} />
        </label>
      </div>

      <div className="data-table-wrap" style={{ marginTop: '0.55rem' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>x</th>
              <th>y = {formatLinearForm(l1.m, l1.c)}</th>
              <th>y = {formatLinearForm(l2.m, l2.c)}</th>
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row) => (
              <tr key={row.x} style={row.isIntersection ? { background: '#E5F3F2', fontWeight: 700 } : undefined}>
                <td>{row.x}</td>
                <td>{row.y1}</td>
                <td>{row.y2}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ProofPanel: React.FC<{ exercise: Exercise }> = ({ exercise }) => {
  const task = exercise.proofTask;
  const [order, setOrder] = useState<string[]>([]);
  const [justs, setJusts] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ProofCheckResult | null>(null);

  useEffect(() => {
    if (task) {
      // Present scrambled deterministically by reversing so student actively orders steps
      setOrder([...task.steps.map((s) => s.id)].reverse());
      setJusts({});
      setResult(null);
    }
  }, [task?.id]);

  if (!task) {
    return (
      <div className="viz-box">
        <strong>Proof & reasoning</strong>
        <p className="small muted">Step-ordering tasks are attached to order-of-operations and linear-equation problems.</p>
      </div>
    );
  }

  const byId = new Map(task.steps.map((s) => [s.id, s]));
  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    const next = order.slice();
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
    setResult(null);
  };

  return (
    <div className="viz-box stack">
      <div>
        <strong>Proof ordering & justification</strong>
        <p className="small muted" style={{ margin: '0.15rem 0 0' }}>
          Goal: {task.goal}. Arrange the steps into any valid order and pick each justification.
        </p>
      </div>
      {order.map((id, idx) => {
        const s = byId.get(id);
        if (!s) return null;
        const st = result?.stepStatuses[id];
        return (
          <div className="proof-card" key={id}>
            <div style={{ flex: 1 }}>
              <div className="row" style={{ marginBottom: '0.2rem' }}>
                <strong style={{ fontSize: '0.9rem' }}>{idx + 1}. {s.text}</strong>
                {st === 'valid' && <span className="badge badge-teal">Valid</span>}
                {st === 'out-of-order' && <span className="badge badge-amber">Order</span>}
                {st === 'wrong-justification' && <span className="badge badge-danger">Reason</span>}
              </div>
              <code style={{ fontFamily: 'var(--font-math)', fontSize: '0.88rem' }}>{s.expression}</code>
              <select
                className="select"
                style={{ minHeight: '34px', fontSize: '0.82rem', marginTop: '0.35rem' }}
                value={justs[id] ?? ''}
                aria-label={`Justification for step ${s.text}`}
                onChange={(e) => {
                  setJusts((prev) => ({ ...prev, [id]: e.target.value }));
                  setResult(null);
                }}
              >
                <option value="">Choose justification…</option>
                {task.justificationChoices.map((choice) => (
                  <option key={choice} value={choice}>{choice}</option>
                ))}
              </select>
            </div>
            <div className="stack" style={{ gap: '0.25rem' }}>
              <button type="button" className="btn btn-sm btn-ghost" aria-label="Move step up" onClick={() => move(idx, -1)} disabled={idx === 0}>↑</button>
              <button type="button" className="btn btn-sm btn-ghost" aria-label="Move step down" onClick={() => move(idx, 1)} disabled={idx === order.length - 1}>↓</button>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn btn-sm btn-primary"
        onClick={() => setResult(validateProofOrder(task.steps, order, justs))}
      >
        Check proof order
      </button>
      {result && (
        <div className={`feedback small ${result.valid ? 'feedback-valid' : 'feedback-invalid'}`}>
          {result.valid
            ? 'Valid reasoning chain! Every step follows logically from the previous state.'
            : result.errors.join(' ')}
        </div>
      )}
    </div>
  );
};
