import { type Exercise, type ExerciseSpec } from '../content/schemas';
import { type Result } from '../core/types';
import { generateExercises, type GenerationError } from '../engines/variant';

export const WORKER_SCHEMA_VERSION = 1;
const DEFAULT_TIMEOUT_MS = 6000;

type Pending = {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
};

/**
 * Small typed client for the Variant generation Web Worker.
 * Ignores stale results whose requestId does not match a live request (§5).
 */
export class MathWorkerClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<string, Pending>();

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    if (this.worker) return this.worker;
    try {
      const w = new Worker(new URL('./math.worker.ts', import.meta.url), { type: 'module' });
      w.addEventListener('message', (event: MessageEvent) => {
        const data = event.data as { requestId?: string; schemaVersion?: number; ok?: boolean; result?: unknown; error?: { code?: string; message?: string } };
        if (!data || typeof data.requestId !== 'string') return;
        const entry = this.pending.get(data.requestId);
        if (!entry) return; // stale or unknown result — ignored
        clearTimeout(entry.timer);
        this.pending.delete(data.requestId);
        if (data.schemaVersion !== WORKER_SCHEMA_VERSION || !data.ok) {
          entry.reject(new Error(data.error?.message ?? 'Worker request failed'));
        } else {
          entry.resolve(data.result);
        }
      });
      w.addEventListener('error', () => {
        for (const [id, entry] of this.pending) {
          clearTimeout(entry.timer);
          entry.reject(new Error('Worker crashed'));
          this.pending.delete(id);
        }
        this.worker = null;
      });
      this.worker = w;
      return w;
    } catch {
      return null;
    }
  }

  generate(spec: ExerciseSpec, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<Result<Exercise[], GenerationError>> {
    const worker = this.ensureWorker();
    if (!worker) return Promise.resolve(generateExercises(spec));

    const requestId = `req-${++this.seq}-${Date.now()}`;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        // Timeout is NOT a wrong answer; fall back to bounded synchronous generation.
        resolve(generateExercises(spec));
      }, timeoutMs);
      this.pending.set(requestId, {
        resolve: (value) => resolve(value as Result<Exercise[], GenerationError>),
        reject: () => resolve(generateExercises(spec)),
        timer,
      });
      worker.postMessage({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, op: 'generate', payload: spec });
    });
  }

  dispose(): void {
    if (this.worker) this.worker.terminate();
    this.worker = null;
    for (const entry of this.pending.values()) clearTimeout(entry.timer);
    this.pending.clear();
  }
}

export const mathWorker = new MathWorkerClient();

/** Generate via worker when available with automatic bounded fallback. */
export async function generateExercisesBounded(spec: ExerciseSpec): Promise<Result<Exercise[], GenerationError>> {
  try {
    return await mathWorker.generate(spec);
  } catch {
    return generateExercises(spec);
  }
}
