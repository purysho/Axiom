import { type Domain, type Rational } from '../core/types';

export type DomainCategory =
  | 'number'
  | 'fractions'
  | 'decimals-percent'
  | 'ratio'
  | 'algebra'
  | 'graphs';

export type RepresentationKind =
  | 'symbolic'
  | 'fraction-strips'
  | 'number-line'
  | 'area-model'
  | 'balance'
  | 'plot'
  | 'proof'
  | 'double-number-line'
  | 'hundred-grid';

export type Objective = {
  id: string;
  title: string;
  shortTitle: string;
  category: DomainCategory;
  description: string;
  ageBand: string;
  ukMapping: string;
  usMapping: string;
  domain: Domain;
  prerequisites: string[];
  supportedLevels: [1, 2, 3];
  supportedRepresentations: RepresentationKind[];
  engines: ('variant' | 'proof' | 'balance' | 'plot' | 'misstep')[];
  requireSimplestForm?: boolean;
  examplePrompt: string;
  limitations: string;
};

export type DiagnosticProbe = {
  id: string;
  prompt: string;
  expression?: string;
  options: {
    id: string;
    label: string;
    supportsRuleIds: string[];
    contradictsRuleIds: string[];
  }[];
  skipAllowed: true;
};

export type InterventionDef = {
  id: string;
  kind: 'cue' | 'worked-example' | 'manipulative' | 'prerequisite' | 'alternative-explanation';
  title: string;
  summary: string;
  representation: RepresentationKind;
  steps: string[];
  /** Visual data parameters so the UI renders a genuine interactive model. */
  visualConfig?: Record<string, unknown>;
};

export type MisconceptionRule = {
  id: string;
  revision: number;
  status: 'baseline-seed' | 'reviewed' | 'draft';
  conceptId: string;
  family: string;
  label: string;
  studentFriendlyLabel: string;
  category: 'conceptual' | 'procedure' | 'arithmetic' | 'notation' | 'prerequisite';
  domain: string;
  errorTransformId: string;
  guards: string[];
  evidencePolicy: {
    answerMatch: 'candidate';
    explicitStepMatch: 'supports';
  };
  probe: DiagnosticProbe;
  prerequisiteIds: string[];
  intervention: InterventionDef;
  transferHint: string;
  review: {
    math: 'pending' | 'approved';
    pedagogy: 'pending' | 'approved';
  };
  licence: 'CC-BY-4.0-seed';
};

export type Exercise = {
  id: string;
  objectiveId: string;
  templateId: string;
  templateVersion: number;
  seed: string;
  prompt: string;
  /** Canonical expression or equation displayed cleanly to student. */
  expression: string;
  /** Exact spoken alternative for screen readers. */
  spokenExpression: string;
  /** Canonical exact expected answer string (checked via math core). */
  answerKey: string;
  /** Readable formatted key for teacher/reveal. */
  answerDisplay: string;
  domain: Domain;
  level: 1 | 2 | 3;
  representation: RepresentationKind;
  requireSimplestForm?: boolean;
  isTransfer?: boolean;
  transferFamily?: string;
  /** Metadata used by visual engines and error simulation (never exposed raw before attempt). */
  params: Record<string, string | number | boolean | Rational>;
  /** Step-by-step worked solution for teacher reveal / classroom mode / worked example. */
  workedSteps: { expression: string; reason: string }[];
  /** Hint ladder without revealing the final answer prematurely. */
  hints: string[];
  /** Optional proof ordering graph for Proof engine tasks. */
  proofTask?: {
    id: string;
    goal: string;
    steps: { id: string; text: string; expression: string; reason: string; requires: string[] }[];
    justificationChoices: string[];
  };
  /** Optional plot config for Plot engine tasks. */
  plotTask?: {
    m1: Rational;
    c1: Rational;
    m2?: Rational;
    c2?: Rational;
    targetY?: Rational;
    label1: string;
    label2?: string;
  };
  /** Optional fraction strip visual data. */
  fractionVisual?: {
    aNum: number;
    aDen: number;
    bNum: number;
    bDen: number;
    op: '+' | '-' | '÷' | '×';
  };
  /** Optional balance safety metadata. */
  balanceSafePhysical?: boolean;
};

export type ExerciseSpec = {
  objectiveId: string;
  level: 1 | 2 | 3;
  count: number;
  seed: string;
  allowNegatives: boolean;
  maxDenominator: number;
  maxCoefficient: number;
  representation: RepresentationKind;
  scaffolding: 'guided' | 'standard' | 'assessment';
  mode: 'practice' | 'assessment';
};

export type Assignment = {
  id: string;
  revision: number;
  title: string;
  notes: string;
  spec: ExerciseSpec;
  exercises: Exercise[];
  contentVersion: string;
  createdAt: string;
  frozen: boolean;
};

export type EvidenceState = 'M0' | 'M1' | 'M2' | 'M3' | 'M4';

export type DiagnosisStatus = 'none' | 'unknown' | 'candidate' | 'supported' | 'contradicted';

export type CandidateMatch = {
  ruleId: string;
  label: string;
  studentFriendlyLabel: string;
  status: 'candidate' | 'supported' | 'contradicted';
  evidence: string[];
  predictedOutput?: string;
};

export type Diagnosis = {
  status: DiagnosisStatus;
  candidates: CandidateMatch[];
  unknownRetained: boolean;
  explanation: string;
  firstErrorLine: number | null;
  probeBudgetUsed: number;
  recommendedInterventionId: string | null;
  teacherNote?: string;
  ruleVersion: string;
  policyVersion: string;
};

export type AttemptRecord = {
  id: string;
  assignmentId: string;
  assignmentRevision: number;
  exerciseId: string;
  objectiveId: string;
  timestamp: string;
  rawAnswer: string;
  workingLines: string[];
  verdict: 'valid' | 'invalid' | 'unknown' | 'syntax-error';
  unsimplifiedEquivalent?: boolean;
  hintsUsed: number;
  probeResponses: { probeId: string; optionId: string; label: string }[];
  diagnosis: Diagnosis;
  isTransfer: boolean;
  transferFamily?: string;
  teacherOverride?: {
    verdict?: 'valid' | 'invalid';
    note: string;
    at: string;
  };
};

export type LocalProfile = {
  id: string;
  alias: string;
  isGuest: boolean;
  locale: 'en-GB' | 'en-US';
  createdAt: string;
};
