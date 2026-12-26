import React from 'react';

type MathDisplayProps = {
  expression: string;
  spoken?: string;
  className?: string;
};

/**
 * Renders mathematical text cleanly with stacked fractions for simple p/q tokens
 * and preserves an explicit accessible spoken label for screen readers.
 */
export const MathDisplay: React.FC<MathDisplayProps> = ({ expression, spoken, className }) => {
  const parts = expression.split(/(\b\d+\/\d+\b)/g);

  return (
    <span className={className ?? 'problem-expr'} aria-label={spoken ?? expression}>
      {parts.map((part, idx) => {
        const match = part.match(/^(\d+)\/(\d+)$/);
        if (match) {
          return (
            <span className="frac" key={idx} aria-hidden="true">
              <span className="frac-num">{match[1]}</span>
              <span className="frac-den">{match[2]}</span>
            </span>
          );
        }
        const pretty = part.replace(/\*/g, '×').replace(/(^|\s)-(\s)/g, '$1−$2');
        return (
          <span key={idx} aria-hidden="true">
            {pretty}
          </span>
        );
      })}
    </span>
  );
};

const MATH_KEYS = ['+', '−', '×', '÷', '/', '^', '(', ')', 'x', '=', '²', '³'];

export const MathKeypad: React.FC<{ onInsert: (symbol: string) => void }> = ({ onInsert }) => (
  <div className="keypad" role="group" aria-label="Mathematical symbol keyboard">
    {MATH_KEYS.map((k) => (
      <button
        key={k}
        type="button"
        className="key-btn"
        onClick={() => onInsert(k === '−' ? '-' : k === '×' ? '*' : k === '÷' ? '/' : k)}
        aria-label={`Insert ${k}`}
      >
        {k}
      </button>
    ))}
  </div>
);
