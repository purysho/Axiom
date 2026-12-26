import React, { useMemo, useState } from 'react';
import { getObjectiveById, OBJECTIVES } from '../../content/objectives';
import { getRuleById } from '../../content/rules';
import { type Assignment, type AttemptRecord, type Exercise } from '../../content/schemas';
import { analyseAttempt } from '../../engines/misstep';
import { generateTransferItem } from '../../engines/variant';
import { exportResponseJson } from '../../export/adapters';
import { buildExerciseSvg, svgToPngBlob } from '../../export/svg';
import { summariseObjectiveEvidence } from '../../learning/evidence';
import { createRandomId } from '../../storage/repository';
import {
  AreaModelVisual,
  BalancePanel,
  FractionStrips,
  NumberLineVisual,
  PlotPanel,
  ProofPanel,
} from '../components/Manipulatives';
import { MathDisplay, MathKeypad } from '../components/MathDisplay';

type Props = {
  assignment: Assignment;
  attempts: AttemptRecord[];
  profileAlias: string;
  isGuest: boolean;
  onSelectObjective: (objectiveId: string) => void;
  onRecordAttempt: (attempt: AttemptRecord) => void;
  onAppendExercise: (ex: Exercise) => void;
};

type EngineTab = 'manipulative' | 'balance' | 'plot' | 'proof' | 'progress';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileStem(ex: Exercise): string {
  return `${ex.objectiveId}-${ex.id}`.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 72);
}

export const StudentView: React.FC<Props> = ({
  assignment,
  attempts,
  profileAlias,
  isGuest,
  onSelectObjective,
  onRecordAttempt,
  onAppendExercise,
}) => {
  const [index, setIndex] = useState(0);
  const [rawAnswer, setRawAnswer] = useState('');
  const [workingText, setWorkingText] = useState('');
  const [hintsShown, setHintsShown] = useState(0);
  const [probeResponses, setProbeResponses] = useState<{ probeId: string; optionId: string; label: string }[]>([]);
  const [lastResult, setLastResult] = useState<ReturnType<typeof analyseAttempt> | null>(null);
  const [showWorked, setShowWorked] = useState(false);
  const [engineTab, setEngineTab] = useState<EngineTab>('manipulative');
  const [exportNote, setExportNote] = useState<string | null>(null);

  const safeIndex = Math.min(index, Math.max(0, assignment.exercises.length - 1));
  const exercise = assignment.exercises[safeIndex];
  const objective = exercise ? getObjectiveById(exercise.objectiveId) : undefined;

  const evidenceSummary = useMemo(
    () => (objective ? summariseObjectiveEvidence(objective.id, attempts) : null),
    [objective, attempts],
  );

  if (!exercise) {
    return (
      <div className="panel">
        <p>No exercises loaded. Select an objective below or create one in Teacher Studio.</p>
      </div>
    );
  }

  const resetForItem = (nextIdx: number) => {
    setIndex(nextIdx);
    setRawAnswer('');
    setWorkingText('');
    setHintsShown(0);
    setProbeResponses([]);
    setLastResult(null);
    setShowWorked(false);
    const nextEx = assignment.exercises[nextIdx];
    if (nextEx?.representation === 'balance') setEngineTab('balance');
    else if (nextEx?.representation === 'plot') setEngineTab('plot');
    else if (nextEx?.representation === 'proof') setEngineTab('proof');
    else setEngineTab('manipulative');
  };

  const runCheck = (overrideProbes?: { probeId: string; optionId: string; label: string }[]) => {
    const activeProbes = overrideProbes ?? probeResponses;
    const lines = workingText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = analyseAttempt({
      exercise,
      rawAnswer,
      workingLines: lines,
      probeResponses: activeProbes,
    });
    setLastResult(res);

    const record: AttemptRecord = {
      id: createRandomId('att'),
      assignmentId: assignment.id,
      assignmentRevision: assignment.revision,
      exerciseId: exercise.id,
      objectiveId: exercise.objectiveId,
      timestamp: new Date().toISOString(),
      rawAnswer,
      workingLines: lines,
      verdict: res.verdict,
      unsimplifiedEquivalent: res.unsimplifiedEquivalent,
      hintsUsed: hintsShown,
      probeResponses: activeProbes,
      diagnosis: res.diagnosis,
      isTransfer: Boolean(exercise.isTransfer),
      transferFamily: exercise.transferFamily,
    };
    onRecordAttempt(record);
  };

  const handleProbeSelect = (probeId: string, optionId: string, label: string) => {
    const next = [...probeResponses.filter((p) => p.probeId !== probeId), { probeId, optionId, label }];
    setProbeResponses(next);
    runCheck(next);
  };

  const activeCandidateRule =
    lastResult?.diagnosis.candidates.find((c) => c.status === 'candidate' || c.status === 'supported')
      ? getRuleById(
          lastResult.diagnosis.candidates.find((c) => c.status === 'supported')?.ruleId ??
            lastResult.diagnosis.candidates[0].ruleId,
        )
      : undefined;

  const handleExportSvg = () => {
    try {
      const svg = buildExerciseSvg(exercise);
      triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${safeFileStem(exercise)}.svg`);
      setExportNote('SVG card downloaded.');
    } catch {
      setExportNote('Could not build the SVG card.');
    }
  };

  const handleExportPng = async () => {
    try {
      const svg = buildExerciseSvg(exercise);
      const png = await svgToPngBlob(svg, 960, 540);
      triggerDownload(png, `${safeFileStem(exercise)}.png`);
      setExportNote('PNG card downloaded (1920×1080).');
    } catch {
      setExportNote('PNG rendering is not available in this browser; try the SVG export instead.');
    }
  };

  const handleTryTransfer = () => {
    const fresh = generateTransferItem(
      exercise.objectiveId,
      exercise.level,
      assignment.exercises.map((e) => e.expression),
      `${Date.now()}`,
    );
    if (fresh) {
      onAppendExercise(fresh);
      resetForItem(assignment.exercises.length);
    }
  };

  const isAssessment = assignment.spec.mode === 'assessment';

  const renderDefaultManipulative = () => {
    if (exercise.fractionVisual) {
      return (
        <FractionStrips
          aNum={exercise.fractionVisual.aNum}
          aDen={exercise.fractionVisual.aDen}
          bNum={exercise.fractionVisual.bNum}
          bDen={exercise.fractionVisual.bDen}
        />
      );
    }
    if (exercise.objectiveId === 'NUM.SIGNED') {
      return (
        <NumberLineVisual
          start={Number(exercise.params.a) || 5}
          jump={Number(exercise.params.b) || 3}
        />
      );
    }
    if (exercise.objectiveId === 'ALG.EXPAND') {
      return (
        <AreaModelVisual
          mode="expand"
          k={Number(exercise.params.k) || 4}
          c={Number(exercise.params.c) || 3}
        />
      );
    }
    if (exercise.objectiveId === 'DEC.MULT') {
      return (
        <AreaModelVisual
          mode="decimal"
          aTenths={Number(exercise.params.aTenths) || 4}
          bTenths={Number(exercise.params.bTenths) || 3}
        />
      );
    }
    if (exercise.objectiveId === 'PCT.OF_QTY') {
      const pct = Number(exercise.params.pct) || 20;
      const whole = Number(exercise.params.whole) || 80;
      return (
        <div className="viz-box">
          <strong>Hundred-grid ({pct}% of {whole})</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '2px', maxWidth: '220px', marginTop: '0.5rem' }}>
            {Array.from({ length: 100 }).map((_, i) => (
              <div key={i} style={{ aspectRatio: '1', borderRadius: '2px', background: i < pct ? '#187D78' : '#E6E1D5' }} />
            ))}
          </div>
          <p className="small muted" style={{ margin: '0.45rem 0 0' }}>
            {pct} out of 100 squares are shaded. Each square represents {whole / 100}.
          </p>
        </div>
      );
    }
    if (exercise.objectiveId === 'RAT.SCALE') {
      const a = Number(exercise.params.a) || 2;
      const b = Number(exercise.params.b) || 3;
      const newA = Number(exercise.params.newA) || 6;
      const k = Number(exercise.params.k) || 3;
      return (
        <div className="viz-box">
          <strong>Double number line scaling</strong>
          <div className="stack" style={{ gap: '0.4rem', marginTop: '0.5rem' }}>
            <div className="row-between" style={{ background: '#E5F3F2', padding: '0.5rem 0.7rem', borderRadius: '6px' }}>
              <span>Part A</span>
              <strong>{a} → (× {k}) → {newA}</strong>
            </div>
            <div className="row-between" style={{ background: '#FBF1D9', padding: '0.5rem 0.7rem', borderRadius: '6px' }}>
              <span>Part B</span>
              <strong>{b} → (× {k}) → ?</strong>
            </div>
          </div>
          <p className="small muted" style={{ margin: '0.45rem 0 0' }}>
            Keep the ratio balanced by multiplying both parts by the exact same factor ({k}), never adding.
          </p>
        </div>
      );
    }
    if (exercise.representation === 'balance') {
      return <BalancePanel initialEquation={exercise.expression} />;
    }
    if (exercise.representation === 'plot') {
      return (
        <PlotPanel
          initialM1={Number(exercise.params.m) || 3}
          initialC1={Number(exercise.params.c) || 6}
          initialC2={Number(exercise.params.targetY) || 21}
        />
      );
    }
    return (
      <div className="viz-box">
        <strong>Working & representation</strong>
        <p className="small muted" style={{ margin: '0.25rem 0 0' }}>
          Use the optional working lines to check each step independently. If your first line contains a mistake, consistent follow-on lines are marked as propagated rather than double-counted.
        </p>
      </div>
    );
  };

  return (
    <div className="stack">
      {/* Quick topic strip so students/reviewers can immediately explore all objectives */}
      <div className="topic-strip" role="tablist" aria-label="Choose mathematics objective">
        {OBJECTIVES.map((obj) => (
          <button
            key={obj.id}
            type="button"
            role="tab"
            aria-selected={assignment.spec.objectiveId === obj.id}
            className={`topic-chip ${assignment.spec.objectiveId === obj.id ? 'active' : ''}`}
            onClick={() => {
              onSelectObjective(obj.id);
              resetForItem(0);
            }}
          >
            {obj.shortTitle}
          </button>
        ))}
      </div>

      <div className="workbench-grid">
        {/* LEFT COLUMN: Problem, Working, Answer & Misstep Diagnosis */}
        <section className="panel stack" aria-label="Active mathematics problem">
          <div className="row-between">
            <div className="row">
              <span className="badge badge-navy">
                Item {safeIndex + 1} of {assignment.exercises.length}
              </span>
              {exercise.isTransfer && <span className="badge badge-amber">Fresh transfer</span>}
              {isAssessment && <span className="badge badge-outline">Assessment mode (no hints)</span>}
            </div>
            <div className="row">
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                disabled={safeIndex === 0}
                onClick={() => resetForItem(safeIndex - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                disabled={safeIndex >= assignment.exercises.length - 1}
                onClick={() => resetForItem(safeIndex + 1)}
              >
                Next
              </button>
            </div>
          </div>

          <div>
            <h2 className="panel-title" style={{ marginBottom: '0.25rem' }}>
              {objective?.title ?? assignment.title}
            </h2>
            <p style={{ margin: 0 }}>{exercise.prompt}</p>
          </div>

          <div className="problem-stage">
            <MathDisplay expression={exercise.expression} spoken={exercise.spokenExpression} />
            <div className="small muted" style={{ marginTop: '0.35rem' }}>
              Seed: <code>{exercise.seed}</code> · Revision {assignment.revision}
              {exercise.requireSimplestForm ? ' · Simplest form requested' : ''}
            </div>
          </div>

          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              runCheck();
            }}
          >
            <div className="field">
              <label htmlFor="ans-input">Your answer</label>
              <input
                id="ans-input"
                className="input math-input"
                placeholder={exercise.objectiveId.includes('EQ') || exercise.objectiveId === 'GRA.LINEAR' ? 'e.g. x = 4 or 4' : 'e.g. 11/12 or 0.12'}
                value={rawAnswer}
                onChange={(e) => setRawAnswer(e.target.value)}
                autoComplete="off"
              />
              <MathKeypad onInsert={(sym) => setRawAnswer((prev) => prev + sym)} />
            </div>

            <div className="field">
              <label htmlFor="working-input">Optional working steps (one step per line)</label>
              <textarea
                id="working-input"
                className="textarea math-input"
                rows={3}
                placeholder={
                  exercise.expression === '4(x + 3) = 28'
                    ? 'Try: 4x + 3 = 28\n4x = 25'
                    : 'Share a step to get more specific feedback...'
                }
                value={workingText}
                onChange={(e) => setWorkingText(e.target.value)}
              />
            </div>

            <div className="row">
              <button type="submit" className="btn btn-primary">
                Check answer
              </button>
              {!isAssessment && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setHintsShown((h) => Math.min(exercise.hints.length, h + 1))}
                  disabled={hintsShown >= exercise.hints.length}
                >
                  {hintsShown === 0 ? 'Show hint' : `Next hint (${hintsShown}/${exercise.hints.length})`}
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleTryTransfer}
              >
                New practice item
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => exportResponseJson(assignment, attempts, profileAlias)}
              >
                Export response JSON
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={handleExportSvg}>
                Export item SVG
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => void handleExportPng()}>
                Export item PNG
              </button>
            </div>
            {exportNote && (
              <div className="small muted" role="status" aria-live="polite">
                {exportNote}
              </div>
            )}
          </form>

          {!isAssessment && hintsShown > 0 && (
            <div className="feedback">
              <strong>Hint ladder</strong>
              <ol className="small" style={{ margin: '0.3rem 0 0', paddingLeft: '1.25rem' }}>
                {exercise.hints.slice(0, hintsShown).map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Feedback & Misstep diagnostic evidence trace */}
          {lastResult && (
            <div
              className={`feedback stack ${
                lastResult.verdict === 'valid'
                  ? 'feedback-valid'
                  : lastResult.verdict === 'syntax-error'
                  ? 'feedback-syntax'
                  : 'feedback-invalid'
              }`}
              role="status"
              aria-live="polite"
            >
              <div className="row-between">
                <strong>
                  {lastResult.verdict === 'valid'
                    ? lastResult.unsimplifiedEquivalent
                      ? 'Equivalent value — simplify to finish'
                      : 'Verified correct'
                    : lastResult.verdict === 'syntax-error'
                    ? 'Could not read that math notation'
                    : lastResult.verdict === 'unknown'
                    ? 'Outside supported exact domain'
                    : 'Not quite yet — let us check the evidence'}
                </strong>
                <span className="badge badge-outline">
                  Diagnosis: {lastResult.diagnosis.status}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.92rem' }}>{lastResult.answerMessage}</p>

              {/* Step-by-step analysis */}
              {lastResult.stepTrace.steps.length > 0 && (
                <div className="stack" style={{ gap: '0.35rem' }}>
                  <strong className="small">Working line check:</strong>
                  {lastResult.stepTrace.steps.map((s) => (
                    <div className="step-row" key={s.index}>
                      <span className="muted small">#{s.index + 1}</span>
                      <div>
                        <code>{s.raw}</code>
                        <div className="small muted">{s.check.message}</div>
                      </div>
                      <span
                        className={`badge ${
                          s.role === 'valid'
                            ? 'badge-teal'
                            : s.role === 'propagated-consistent'
                            ? 'badge-outline'
                            : s.role === 'syntax-error'
                            ? 'badge-danger'
                            : 'badge-amber'
                        }`}
                      >
                        {s.role === 'valid'
                          ? 'Valid'
                          : s.role === 'first-error'
                          ? 'First error'
                          : s.role === 'propagated-consistent'
                          ? 'Consistent with prev'
                          : s.role === 'independent-error'
                          ? 'New error'
                          : s.role === 'syntax-error'
                          ? 'Syntax'
                          : 'Unknown'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Evidence-based explanation & competing hypotheses */}
              {lastResult.verdict !== 'valid' && lastResult.verdict !== 'syntax-error' && (
                <div style={{ borderTop: '1px solid rgba(23,48,71,0.12)', paddingTop: '0.6rem' }}>
                  <p className="small" style={{ margin: 0 }}>
                    <strong>Misstep note:</strong> {lastResult.diagnosis.explanation}
                  </p>
                  {lastResult.diagnosis.candidates.length > 0 && (
                    <ul className="small" style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                      {lastResult.diagnosis.candidates.map((c) => (
                        <li key={c.ruleId}>
                          <strong>{c.studentFriendlyLabel}</strong>{' '}
                          <span className={`badge ${c.status === 'supported' ? 'badge-teal' : c.status === 'contradicted' ? 'badge-outline' : 'badge-amber'}`}>
                            {c.status}
                          </span>
                          <div className="muted">{c.evidence.join(' ')}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Discriminating follow-up probe */}
              {!isAssessment && activeCandidateRule && lastResult.verdict !== 'valid' && (
                <div className="panel" style={{ padding: '0.75rem 0.9rem' }}>
                  <div className="row-between" style={{ marginBottom: '0.35rem' }}>
                    <strong className="small">Quick follow-up check (helps narrow down the cause)</strong>
                    <span className="badge badge-outline">Seed rule · review pending</span>
                  </div>
                  <p className="small" style={{ margin: '0 0 0.5rem' }}>{activeCandidateRule.probe.prompt}</p>
                  <div className="row">
                    {activeCandidateRule.probe.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => handleProbeSelect(activeCandidateRule.probe.id, opt.id, opt.label)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isAssessment && (
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setShowWorked((v) => !v)}
                  >
                    {showWorked ? 'Hide worked steps' : 'Reveal worked steps'}
                  </button>
                </div>
              )}

              {showWorked && !isAssessment && (
                <ol className="small" style={{ margin: '0.2rem 0 0', paddingLeft: '1.25rem' }}>
                  {exercise.workedSteps.map((st, i) => (
                    <li key={i}>
                      <code style={{ fontFamily: 'var(--font-math)', fontWeight: 700 }}>{st.expression}</code> — {st.reason}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Visual Engines & Local Evidence */}
        <aside className="panel stack" aria-label="Interactive visual engines">
          <div className="engine-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={engineTab === 'manipulative'}
              className={`engine-tab ${engineTab === 'manipulative' ? 'active' : ''}`}
              onClick={() => setEngineTab('manipulative')}
            >
              Visual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={engineTab === 'balance'}
              className={`engine-tab ${engineTab === 'balance' ? 'active' : ''}`}
              onClick={() => setEngineTab('balance')}
            >
              Balance
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={engineTab === 'plot'}
              className={`engine-tab ${engineTab === 'plot' ? 'active' : ''}`}
              onClick={() => setEngineTab('plot')}
            >
              Plot
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={engineTab === 'proof'}
              className={`engine-tab ${engineTab === 'proof' ? 'active' : ''}`}
              onClick={() => setEngineTab('proof')}
            >
              Proof
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={engineTab === 'progress'}
              className={`engine-tab ${engineTab === 'progress' ? 'active' : ''}`}
              onClick={() => setEngineTab('progress')}
            >
              Evidence
            </button>
          </div>

          {engineTab === 'manipulative' && renderDefaultManipulative()}
          {engineTab === 'balance' && (
            <BalancePanel
              initialEquation={exercise.expression.includes('=') ? exercise.expression : '4(x + 3) = 28'}
            />
          )}
          {engineTab === 'plot' && (
            <PlotPanel
              initialM1={exercise.plotTask ? Number(exercise.plotTask.m1.n) : 3}
              initialC1={exercise.plotTask ? Number(exercise.plotTask.c1.n) : 6}
              initialC2={exercise.plotTask?.targetY ? Number(exercise.plotTask.targetY.n) : 21}
            />
          )}
          {engineTab === 'proof' && <ProofPanel exercise={exercise} />}

          {engineTab === 'progress' && evidenceSummary && (
            <div className="stack">
              <div className="viz-box">
                <div className="row-between" style={{ marginBottom: '0.35rem' }}>
                  <strong>Local evidence ({objective?.shortTitle})</strong>
                  <span className="badge badge-teal">
                    {evidenceSummary.state} · {evidenceSummary.stateLabel}
                  </span>
                </div>
                <p className="small muted" style={{ margin: '0 0 0.5rem' }}>{evidenceSummary.note}</p>
                <div className="small">
                  <div>Attempts recorded: <strong>{evidenceSummary.totalAttempts}</strong></div>
                  <div>Unassisted valid: <strong>{evidenceSummary.unassistedValidCount}</strong></div>
                  <div>Transfer items valid: <strong>{evidenceSummary.transferValidCount}</strong></div>
                  <div>Optional review due: <strong>{evidenceSummary.nextReviewDue ?? '—'}</strong></div>
                </div>
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                {isGuest
                  ? 'Guest mode is active: records stay only in memory until you close this tab or export.'
                  : 'Stored locally in this browser only. No rankings, no permanent labels, no uploads.'}
              </p>
            </div>
          )}

          <div className="panel-cream small">
            <strong>Need a quick demo?</strong>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Try <code>3/7</code> on <em>2/3 + 1/4</em> to see candidate-only diagnosis + fraction strips, or open <em>Linear equations</em> and enter working line <code>4x + 3 = 28</code> followed by <code>4x = 25</code> to see first-error vs propagated tracking.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
