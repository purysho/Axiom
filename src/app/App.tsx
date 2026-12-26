import React, { useEffect, useState } from 'react';
import { CONTENT_VERSION, getObjectiveById } from '../content/objectives';
import { type Assignment, type AttemptRecord, type Exercise, type ExerciseSpec, type LocalProfile } from '../content/schemas';
import { generateExercises } from '../engines/variant';
import {
  clearAllDataAsync,
  createEmptyWorkspace,
  createRandomId,
  loadWorkspace,
  loadWorkspaceAsync,
  mergeAttempts,
  saveWorkspaceAsync,
  type StoredWorkspace,
} from '../storage/repository';
import { ClassroomView } from './views/ClassroomView';
import { CoverageView } from './views/CoverageView';
import { StudentView } from './views/StudentView';
import { TeacherView } from './views/TeacherView';

type AppMode = 'student' | 'teacher' | 'classroom' | 'coverage';

function buildInitialAssignment(objectiveId = 'FRA.ADD.UNLIKE'): Assignment {
  const obj = getObjectiveById(objectiveId);
  const spec: ExerciseSpec = {
    objectiveId,
    level: 2,
    count: 4,
    seed: 'axiom-demo',
    allowNegatives: true,
    maxDenominator: 12,
    maxCoefficient: 6,
    representation: obj?.supportedRepresentations[0] ?? 'symbolic',
    scaffolding: 'guided',
    mode: 'practice',
  };
  const gen = generateExercises(spec);
  return {
    id: 'demo-r1',
    revision: 1,
    title: obj?.title ?? 'Axiom Practice',
    notes: 'Seeded demo activity generated locally with exact verification.',
    spec,
    exercises: gen.ok ? gen.value : [],
    contentVersion: CONTENT_VERSION,
    createdAt: new Date().toISOString(),
    frozen: false,
  };
}

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('student');
  // Start from a synchronous localStorage peek so first paint is instant; the
  // IndexedDB snapshot (ADR-004) replaces it as soon as hydration completes.
  const [workspace, setWorkspace] = useState<StoredWorkspace>(() => {
    const loaded = loadWorkspace();
    if (loaded.workspace.assignments.length === 0) {
      return {
        ...loaded.workspace,
        assignments: [buildInitialAssignment('FRA.ADD.UNLIKE')],
      };
    }
    return loaded.workspace;
  });
  const [hydrated, setHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(() => loadWorkspace().error ?? null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [aliasInput, setAliasInput] = useState('');
  const [showHelpModal, setShowHelpModal] = useState(false);

  const activeProfile: LocalProfile = workspace.profile ?? {
    id: 'guest',
    alias: 'Guest',
    isGuest: true,
    locale: 'en-GB',
    createdAt: new Date().toISOString(),
  };

  const activeAssignment = workspace.assignments[0] ?? buildInitialAssignment('FRA.ADD.UNLIKE');

  // Hydrate from IndexedDB (migrating legacy localStorage data on first run).
  useEffect(() => {
    let cancelled = false;
    void loadWorkspaceAsync().then((res) => {
      if (cancelled) return;
      const ws = res.workspace;
      setWorkspace(
        ws.assignments.length === 0
          ? { ...ws, assignments: [buildInitialAssignment('FRA.ADD.UNLIKE')] }
          : ws,
      );
      if (res.error) setStorageWarning(res.error);
      else if (res.migrated) {
        setStorageWarning(
          'Your earlier local Axiom records were moved to IndexedDB storage. The previous localStorage copy is kept as a backup and is no longer updated.',
        );
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced save. Guest mode never writes anything to the device.
  useEffect(() => {
    if (!hydrated || activeProfile.isGuest) return;
    const timer = setTimeout(() => {
      void saveWorkspaceAsync(workspace).then((res) => {
        if (!res.ok && res.error) setStorageWarning(res.error);
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [workspace, activeProfile.isGuest, hydrated]);

  const handleSelectObjective = (objectiveId: string) => {
    const nextAsg = buildInitialAssignment(objectiveId);
    setWorkspace((prev) => ({ ...prev, assignments: [nextAsg] }));
  };

  const handleUpdateAssignment = (next: Assignment) => {
    setWorkspace((prev) => ({ ...prev, assignments: [next] }));
  };

  const handleRecordAttempt = (attempt: AttemptRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      attempts: [...prev.attempts, attempt],
    }));
  };

  const handleAppendExercise = (ex: Exercise) => {
    setWorkspace((prev) => {
      const cur = prev.assignments[0] ?? buildInitialAssignment(ex.objectiveId);
      return {
        ...prev,
        assignments: [{ ...cur, exercises: [...cur.exercises, ex] }],
      };
    });
  };

  const handleImportAttempts = (incoming: AttemptRecord[]) => {
    const merged = mergeAttempts(workspace.attempts, incoming);
    setWorkspace((prev) => ({ ...prev, attempts: mergeAttempts(prev.attempts, incoming).attempts }));
    setStorageWarning(
      `Response import: added ${merged.added}, skipped ${merged.duplicates} duplicate(s)` +
        (merged.conflicts.length > 0
          ? `, kept your existing copy for ${merged.conflicts.length} conflicting id(s).`
          : '.'),
    );
  };

  const handleOverrideAttempt = (attemptId: string, note: string, verdict?: 'valid' | 'invalid') => {
    setWorkspace((prev) => ({
      ...prev,
      attempts: prev.attempts.map((a) =>
        a.id === attemptId
          ? { ...a, teacherOverride: { verdict, note, at: new Date().toISOString() } }
          : a,
      ),
    }));
  };

  const handleDeleteAllData = () => {
    const fresh = createEmptyWorkspace();
    setWorkspace({
      ...fresh,
      assignments: [buildInitialAssignment('FRA.ADD.UNLIKE')],
    });
    void clearAllDataAsync().then((res) => {
      setStorageWarning(
        res.ok
          ? 'Local records and profile were deleted from this browser (IndexedDB and legacy localStorage).'
          : res.error ?? 'Could not clear all local data.',
      );
    });
  };

  const saveLocalProfile = (isGuest: boolean) => {
    const nextProfile: LocalProfile = isGuest
      ? { id: 'guest', alias: 'Guest', isGuest: true, locale: 'en-GB', createdAt: new Date().toISOString() }
      : {
          id: createRandomId('loc'),
          alias: aliasInput.trim() || 'Learner',
          isGuest: false,
          locale: 'en-GB',
          createdAt: new Date().toISOString(),
        };
    setWorkspace((prev) => ({ ...prev, profile: nextProfile }));
    setShowProfileModal(false);
  };

  const isClassroomActive = mode === 'classroom';
  if (isClassroomActive) {
    return <ClassroomView assignment={activeAssignment} onExit={() => setMode('student')} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">A</div>
          <div>
            <h1 className="brand-title">Axiom</h1>
            <p className="brand-sub">Every mistake is an opportunity to understand.</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Axiom modes">
          <button type="button" className={`nav-tab ${mode === 'student' ? 'active' : ''}`} onClick={() => setMode('student')}>
            Student Player
          </button>
          <button type="button" className={`nav-tab ${mode === 'teacher' ? 'active' : ''}`} onClick={() => setMode('teacher')}>
            Teacher Studio
          </button>
          <button type="button" className={`nav-tab ${isClassroomActive ? 'active' : ''}`} onClick={() => setMode('classroom')}>
            Classroom
          </button>
          <button type="button" className={`nav-tab ${mode === 'coverage' ? 'active' : ''}`} onClick={() => setMode('coverage')}>
            Coverage
          </button>
        </nav>

        <div className="topbar-meta">
          <button
            type="button"
            className="profile-pill"
            onClick={() => setShowProfileModal(true)}
            title="Switch between Guest and local profile"
          >
            <span className="dot" aria-hidden="true" />
            <span>{activeProfile.isGuest ? 'Guest (no save)' : `Local: ${activeProfile.alias}`}</span>
          </button>
          <button
            type="button"
            className="profile-pill"
            onClick={() => setShowHelpModal(true)}
          >
            Help
          </button>
        </div>
      </header>

      <main className="main-content">
        {storageWarning && (
          <div className="storage-banner" role="alert">
            <span>{storageWarning}</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setStorageWarning(null)}>
              Dismiss
            </button>
          </div>
        )}

        {mode === 'student' && (
          <StudentView
            assignment={activeAssignment}
            attempts={workspace.attempts}
            profileAlias={activeProfile.alias}
            isGuest={activeProfile.isGuest}
            onSelectObjective={handleSelectObjective}
            onRecordAttempt={handleRecordAttempt}
            onAppendExercise={handleAppendExercise}
          />
        )}

        {mode === 'teacher' && (
          <TeacherView
            assignment={activeAssignment}
            attempts={workspace.attempts}
            workspace={workspace}
            onUpdateAssignment={handleUpdateAssignment}
            onImportAttempts={handleImportAttempts}
            onOverrideAttempt={handleOverrideAttempt}
            onEnterClassroom={() => setMode('classroom')}
            onDeleteAllData={handleDeleteAllData}
          />
        )}

        {mode === 'coverage' && <CoverageView />}
      </main>

      <footer className="footer">
        Axiom · Local-first exact mathematics workbench · No accounts, no tracking, no paid APIs · Baseline rules pending educator review
      </footer>

      {showProfileModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
          <div className="modal-card stack">
            <h2 id="profile-modal-title" className="panel-title">Profile & shared-device privacy</h2>
            <p className="small muted" style={{ margin: 0 }}>
              Guest mode works without login and writes <strong>no persistent records</strong> to this device. A local profile stores an alias only (never a real name, birthdate, or school) in this browser. Anyone using this device can read local browser storage.
            </p>
            <div className="field">
              <label htmlFor="alias-input">Optional local alias</label>
              <input
                id="alias-input"
                className="input"
                placeholder="e.g. Desk-4 or Year8-Blue"
                value={aliasInput}
                onChange={(e) => setAliasInput(e.target.value)}
              />
            </div>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => saveLocalProfile(false)}>
                Save local profile
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => saveLocalProfile(true)}>
                Continue as Guest
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowProfileModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showHelpModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="help-modal-title">
          <div className="modal-card stack">
            <h2 id="help-modal-title" className="panel-title">Axiom quick guide & input syntax</h2>
            <ul className="small" style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.35rem' }}>
              <li><strong>Exact input:</strong> Fractions (<code>11/12</code>), finite decimals (<code>0.3</code>), integers, powers (<code>2^3</code>), single variable <code>x</code> (<code>3x+6=21</code>, <code>4(x+3)=28</code>).</li>
              <li><strong>Ambiguity safety:</strong> Write <code>(1/2)x</code> or <code>1/(2x)</code> instead of ambiguous <code>1/2x</code>.</li>
              <li><strong>Alternative methods:</strong> For <code>4(x+3)=28</code>, both dividing by 4 first and expanding first are accepted.</li>
              <li><strong>Working steps:</strong> Enter one line per step. Consistent arithmetic after an earlier mistake is flagged as <em>Consistent with prev</em>—never double-counted.</li>
              <li><strong>Offline distribution:</strong> Open Teacher Studio to export standalone offline HTML, <code>.axiom.json</code>, printable worksheet + separate key, or CSV.</li>
            </ul>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => setShowHelpModal(false)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
