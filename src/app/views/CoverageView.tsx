import React from 'react';
import { CONTENT_VERSION, OBJECTIVES } from '../../content/objectives';
import { MISCONCEPTION_RULES } from '../../content/rules';

export const CoverageView: React.FC = () => (
  <div className="stack">
    <section className="panel stack">
      <div className="panel-header" style={{ marginBottom: 0 }}>
        <div>
          <h2 className="panel-title">Coverage manifest & limitations</h2>
          <p className="small muted" style={{ margin: 0 }}>
            Content pack: <code>{CONTENT_VERSION}</code> · Free, local-first, zero external APIs or fonts
          </p>
        </div>
        <span className="badge badge-amber">Baseline seed — educator review pending</span>
      </div>
      <p className="small" style={{ margin: 0 }}>
        Axiom implements the five integrated engines (<strong>Variant</strong>, <strong>Proof</strong>, <strong>Balance</strong>, <strong>Plot</strong>, and <strong>Misstep</strong>) over one exact BigInt rational & linear kernel. Unsupported nonlinear expressions or variable denominators return <code>unknown</code> rather than guessing.
      </p>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Objective</th>
              <th>Engines</th>
              <th>Curriculum discovery mapping</th>
              <th>Declared limitations</th>
            </tr>
          </thead>
          <tbody>
            {OBJECTIVES.map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>{o.title}</strong>
                  <div className="small muted">{o.id} · {o.ageBand}</div>
                </td>
                <td className="small">{o.engines.join(', ')}</td>
                <td className="small muted">
                  <div>{o.ukMapping}</div>
                  <div>{o.usMapping}</div>
                </td>
                <td className="small muted">{o.limitations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section className="panel stack">
      <div>
        <h2 className="panel-title">Baseline diagnostic rule inventory ({MISCONCEPTION_RULES.length} seed families)</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Per AX-SRS-001 §7.3, every shipped public pack requires independent mathematics and pedagogy review. Rules below are clearly flagged as <em>baseline-seed</em> (review pending).
        </p>
      </div>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Rule ID</th>
              <th>Family</th>
              <th>Observable pattern</th>
              <th>Intervention</th>
              <th>Review status</th>
            </tr>
          </thead>
          <tbody>
            {MISCONCEPTION_RULES.map((r) => (
              <tr key={r.id}>
                <td><code>{r.id}</code></td>
                <td>{r.family}</td>
                <td className="small">{r.label}</td>
                <td className="small">{r.intervention.title}</td>
                <td>
                  <span className="badge badge-amber">
                    math: {r.review.math} / ped: {r.review.pedagogy}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </div>
);
