import React, { useMemo, useRef, useState } from 'react';
import { CONTENT_VERSION, getObjectiveById, OBJECTIVES } from '../../content/objectives';
import { type Assignment, type AttemptRecord, type ExerciseSpec } from '../../content/schemas';
import { generateExercisesBounded } from '../../workers/mathClient';
import {
  exportAssignmentJson,
  exportAttemptsCsv,
  exportBackupJson,
  exportPrintableWorksheet,
  exportStandaloneHtml,
  validateAssignmentImport,
  validateResponseImport,
} from '../../export/adapters';
import { summariseObjectiveEvidence } from '../../learning/evidence';
import { createRandomId, type StoredWorkspace } from '../../storage/repository';
import { DownloadPanel } from '../components/DownloadPanel';

type Props = {
  assignment: Assignment;
  attempts: AttemptRecord[];
  workspace: StoredWorkspace;
  onUpdateAssignment: (next: Assignment) => void;
  onImportAttempts: (incoming: AttemptRecord[]) => void;
  onOverrideAttempt: (attemptId: string, note: string, verdict?: 'valid' | 'invalid') => void;
  onEnterClassroom: () => void;
  onDeleteAllData: () => void;
};

export const TeacherView: React.FC<Props> = ({
  assignment,
  attempts,
  workspace,
  onUpdateAssignment,
  onImportAttempts,
  onOverrideAttempt,
  onEnterClassroom,
  onDeleteAllData,
}) => {
  const [spec, setSpec] = useState<ExerciseSpec>(assignment.spec);
  const [title, setTitle] = useState(assignment.title);
  const [genError, setGenError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [overrideNote, setOverrideNote] = useState<Record<string, string>>({});
  const assignFileRef = useRef<HTMLInputElement>(null);
  const respFileRef = useRef<HTMLInputElement>(null);

  const objective = getObjectiveById(spec.objectiveId);

  const evidenceRows = useMemo(
    () =>
      OBJECTIVES.map((o) => ({
        obj: o,
        summary: summariseObjectiveEvidence(o.id, attempts),
      })).filter((r) => r.summary.totalAttempts > 0 || r.obj.id === spec.objectiveId),
    [attempts, spec.objectiveId],
  );

  const handleGenerate = async (freeze: boolean) => {
    if (generating) return;
    setGenerating(true);
    try {
      // Bounded generation runs in a Web Worker when available; stale requests
      // are ignored and a timeout falls back to the same pure synchronous engine.
      const res = await generateExercisesBounded(spec);
      if (!res.ok) {
        setGenError(res.error.message);
        return;
      }
      setGenError(null);
      const nextRev = assignment.frozen ? assignment.revision + 1 : assignment.revision;
      onUpdateAssignment({
        id: assignment.frozen ? createRandomId('asg') : assignment.id,
        revision: nextRev,
        title: title.trim() || objective?.title || 'Axiom Activity',
        notes: assignment.notes,
        spec,
        exercises: res.value,
        contentVersion: CONTENT_VERSION,
        createdAt: new Date().toISOString(),
        frozen: freeze,
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleFileImport = (file: File | undefined, kind: 'assignment' | 'response') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      if (kind === 'assignment') {
        const res = validateAssignmentImport(text);
        if (!res.ok) {
          setImportStatus(`Import rejected: ${res.error}`);
          return;
        }
        onUpdateAssignment(res.assignment);
        setSpec(res.assignment.spec);
        setTitle(res.assignment.title);
        setImportStatus(`Loaded assignment "${res.assignment.title}" (r${res.assignment.revision}, ${res.assignment.exercises.length} items).`);
      } else {
        const res = validateResponseImport(text);
        if (!res.ok) {
          setImportStatus(`Response import rejected: ${res.error}`);
          return;
        }
        onImportAttempts(res.attempts);
        setImportStatus(`Imported ${res.attempts.length} attempt(s) from ${res.alias}. Formative local evidence updated.`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="teacher-grid">
      {/* LEFT: Generator & Constraint Controls */}
      <section className="panel stack" aria-label="Assignment generator">
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="panel-title">Teacher Studio</h2>
            <p className="small muted" style={{ margin: 0 }}>Configure, validate, freeze & export</p>
          </div>
          <span className={`badge ${assignment.frozen ? 'badge-navy' : 'badge-amber'}`}>
            {assignment.frozen ? `Frozen r${assignment.revision}` : 'Draft'}
          </span>
        </div>

        <div className="field">
          <label htmlFor="t-title">Activity title</label>
          <input id="t-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="t-obj">Objective</label>
          <select
            id="t-obj"
            className="select"
            value={spec.objectiveId}
            onChange={(e) => setSpec((s) => ({ ...s, objectiveId: e.target.value }))}
          >
            {OBJECTIVES.map((o) => (
              <option key={o.id} value={o.id}>{o.title}</option>
            ))}
          </select>
          {objective && <span className="small muted">{objective.limitations}</span>}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
          <div className="field">
            <label htmlFor="t-level">Level</label>
            <select
              id="t-level"
              className="select"
              value={spec.level}
              onChange={(e) => setSpec((s) => ({ ...s, level: Number(e.target.value) as 1 | 2 | 3 }))}
            >
              <option value={1}>Level 1 (Core)</option>
              <option value={2}>Level 2 (Standard)</option>
              <option value={3}>Level 3 (Extended)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="t-count">Item count</label>
            <input
              id="t-count"
              type="number"
              min={1}
              max={100}
              className="input"
              value={spec.count}
              onChange={(e) => setSpec((s) => ({ ...s, count: Number(e.target.value) || 1 }))}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
          <div className="field">
            <label htmlFor="t-seed">Seed</label>
            <input
              id="t-seed"
              className="input math-input"
              value={spec.seed}
              onChange={(e) => setSpec((s) => ({ ...s, seed: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="t-mode">Mode</label>
            <select
              id="t-mode"
              className="select"
              value={spec.mode}
              onChange={(e) => setSpec((s) => ({ ...s, mode: e.target.value as 'practice' | 'assessment' }))}
            >
              <option value="practice">Practice (hints on)</option>
              <option value="assessment">Assessment (hints off)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
          <div className="field">
            <label htmlFor="t-den">Max denominator</label>
            <input
              id="t-den"
              type="number"
              min={2}
              max={20}
              className="input"
              value={spec.maxDenominator}
              onChange={(e) => setSpec((s) => ({ ...s, maxDenominator: Number(e.target.value) || 2 }))}
            />
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minHeight: '44px' }}>
              <input
                type="checkbox"
                checked={spec.allowNegatives}
                onChange={(e) => setSpec((s) => ({ ...s, allowNegatives: e.target.checked }))}
              />
              Allow negatives
            </label>
          </div>
        </div>

        {genError && (
          <div className="feedback feedback-syntax small" role="alert">
            {genError}
          </div>
        )}

        <div className="row">
          <button type="button" className="btn btn-primary" disabled={generating} onClick={() => void handleGenerate(false)}>
            {generating ? 'Generating…' : 'Generate & validate'}
          </button>
          <button type="button" className="btn btn-navy" disabled={generating} onClick={() => void handleGenerate(true)}>
            Freeze revision
          </button>
        </div>
      </section>

      {/* RIGHT: Preview, Export Hub, Import & Evidence Review */}
      <div className="stack">
        <section className="panel stack">
          <div className="row-between">
            <div>
              <h2 className="panel-title">Distribution & export hub</h2>
              <p className="small muted" style={{ margin: 0 }}>
                {assignment.title} · Revision {assignment.revision} · {assignment.exercises.length} verified items
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-navy" onClick={onEnterClassroom}>
              Open Classroom Mode
            </button>
          </div>

          <div className="row">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => exportStandaloneHtml(assignment)}>
              Export standalone HTML
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => exportAssignmentJson(assignment)}>
              Export .axiom.json
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => exportPrintableWorksheet(assignment, false)}>
              Print worksheet
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => exportPrintableWorksheet(assignment, true)}>
              Print + separate key
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => exportAttemptsCsv(attempts)}>
              Export CSV
            </button>
          </div>

          <div className="row" style={{ borderTop: '1px solid var(--border)', paddingTop: '0.65rem' }}>
            <input ref={assignFileRef} type="file" accept=".json" hidden onChange={(e) => handleFileImport(e.target.files?.[0], 'assignment')} />
            <input ref={respFileRef} type="file" accept=".json" hidden onChange={(e) => handleFileImport(e.target.files?.[0], 'response')} />
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => assignFileRef.current?.click()}>
              Import assignment JSON
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => respFileRef.current?.click()}>
              Import response JSON
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => exportBackupJson(workspace)}>
              Backup local data
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                if (window.confirm('Delete all local Axiom records and profile from this browser? Export a backup first if needed.')) {
                  onDeleteAllData();
                }
              }}
            >
              Delete local data
            </button>
          </div>

          {importStatus && <div className="feedback feedback-valid small">{importStatus}</div>}

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Expression</th>
                  <th>Exact key</th>
                  <th>Prompt</th>
                </tr>
              </thead>
              <tbody>
                {assignment.exercises.map((ex, i) => (
                  <tr key={ex.id}>
                    <td>{i + 1}</td>
                    <td><code style={{ fontFamily: 'var(--font-math)', fontWeight: 700 }}>{ex.expression}</code></td>
                    <td><code style={{ fontFamily: 'var(--font-math)' }}>{ex.answerDisplay}</code></td>
                    <td className="small muted">{ex.prompt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel stack">
          <div>
            <h2 className="panel-title">Evidence by objective (formative, no rankings)</h2>
            <p className="small muted" style={{ margin: 0 }}>
              Heuristic states M0–M4 are pending educator calibration. Teachers can annotate overrides with provenance.
            </p>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Objective</th>
                  <th>State</th>
                  <th>Attempts</th>
                  <th>Unassisted valid</th>
                  <th>Review due</th>
                </tr>
              </thead>
              <tbody>
                {evidenceRows.map(({ obj, summary }) => (
                  <tr key={obj.id}>
                    <td>{obj.shortTitle}</td>
                    <td><span className="badge badge-teal">{summary.state} · {summary.stateLabel}</span></td>
                    <td>{summary.totalAttempts}</td>
                    <td>{summary.unassistedValidCount}</td>
                    <td>{summary.nextReviewDue ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {attempts.length > 0 && (
            <details>
              <summary className="small" style={{ fontWeight: 600, cursor: 'pointer' }}>
                Inspect & annotate individual attempts ({attempts.length})
              </summary>
              <div className="stack" style={{ marginTop: '0.5rem', gap: '0.45rem' }}>
                {attempts.slice().reverse().slice(0, 12).map((a) => (
                  <div key={a.id} className="proof-card">
                    <div style={{ flex: 1 }}>
                      <div className="row">
                        <strong className="small">{a.objectiveId}</strong>
                        <span className={`badge ${a.verdict === 'valid' ? 'badge-teal' : 'badge-amber'}`}>{a.verdict}</span>
                        <span className="small muted">Answer: <code>{a.rawAnswer || '—'}</code></span>
                      </div>
                      <div className="small muted">{a.diagnosis.explanation}</div>
                      {a.teacherOverride && (
                        <div className="small" style={{ color: 'var(--teal-dark)', marginTop: '0.2rem' }}>
                          Override ({a.teacherOverride.verdict ?? 'note'}): {a.teacherOverride.note}
                        </div>
                      )}
                      <div className="row" style={{ marginTop: '0.3rem' }}>
                        <input
                          className="input"
                          style={{ minHeight: '32px', maxWidth: '240px', fontSize: '0.82rem' }}
                          placeholder="Teacher annotation..."
                          value={overrideNote[a.id] ?? ''}
                          onChange={(e) => setOverrideNote((prev) => ({ ...prev, [a.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => {
                            onOverrideAttempt(a.id, overrideNote[a.id] || 'Reviewed by teacher', 'valid');
                            setOverrideNote((prev) => ({ ...prev, [a.id]: '' }));
                          }}
                        >
                          Mark valid
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>

        <DownloadPanel />
      </div>
    </div>
  );
};
