import React, { useState } from 'react';
import { type Assignment } from '../../content/schemas';
import { MathDisplay } from '../components/MathDisplay';

type Props = {
  assignment: Assignment;
  onExit: () => void;
};

/**
 * Classroom / Projector Mode (AX-F21):
 * - Large high-contrast notation
 * - One task at a time
 * - ZERO private learner data or teacher-only keys visible by default
 * - Manual step-by-step & answer reveal
 */
export const ClassroomView: React.FC<Props> = ({ assignment, onExit }) => {
  const [index, setIndex] = useState(0);
  const [revealedSteps, setRevealedSteps] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const ex = assignment.exercises[Math.min(index, assignment.exercises.length - 1)];

  const move = (delta: number) => {
    setIndex((i) => Math.max(0, Math.min(assignment.exercises.length - 1, i + delta)));
    setRevealedSteps(0);
    setShowAnswer(false);
  };

  return (
    <div className="classroom-shell" role="region" aria-label="Classroom projector view">
      <div className="row-between">
        <div>
          <strong style={{ fontSize: '1.1rem' }}>Axiom Classroom Mode</strong>
          <div style={{ fontSize: '0.82rem', color: '#C7D4DF' }}>
            {assignment.title} · Problem {index + 1} of {assignment.exercises.length} · No learner data displayed
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onExit}>
          Exit projector mode
        </button>
      </div>

      {ex && (
        <div className="classroom-card">
          <p style={{ fontSize: '1.35rem', maxWidth: '760px', margin: '0 0 0.5rem' }}>{ex.prompt}</p>
          <MathDisplay
            expression={ex.expression}
            spoken={ex.spokenExpression}
            className="classroom-expr"
          />

          {revealedSteps > 0 && (
            <div className="stack" style={{ maxWidth: '680px', width: '100%', marginTop: '1rem', textAlign: 'left' }}>
              {ex.workedSteps.slice(0, revealedSteps).map((s, i) => (
                <div key={i} className="panel" style={{ padding: '0.75rem 1rem', fontSize: '1.1rem' }}>
                  <code style={{ fontFamily: 'var(--font-math)', fontWeight: 700 }}>{s.expression}</code>
                  <span className="muted"> — {s.reason}</span>
                </div>
              ))}
            </div>
          )}

          {showAnswer && (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.75rem 1.75rem',
                borderRadius: '10px',
                background: '#187D78',
                color: '#fff',
                fontSize: '1.75rem',
                fontFamily: 'var(--font-math)',
                fontWeight: 800,
              }}
            >
              Answer: {ex.answerDisplay}
            </div>
          )}
        </div>
      )}

      <div className="row-between">
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={() => move(-1)} disabled={index === 0}>
            Previous task
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => move(1)}
            disabled={index >= assignment.exercises.length - 1}
          >
            Next task
          </button>
        </div>
        <div className="row">
          {ex && (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRevealedSteps((s) => Math.min(ex.workedSteps.length, s + 1))}
                disabled={revealedSteps >= ex.workedSteps.length}
              >
                Reveal next step ({revealedSteps}/{ex.workedSteps.length})
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowAnswer((v) => !v)}
              >
                {showAnswer ? 'Hide answer' : 'Reveal answer'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
