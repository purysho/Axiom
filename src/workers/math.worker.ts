/// <reference lib="webworker" />
import { generateExercises } from '../engines/variant';
import { analyseAttempt } from '../engines/misstep';

export const WORKER_SCHEMA_VERSION = 1;
export const MAX_WORKER_PAYLOAD_BYTES = 512 * 1024;

type WorkerRequest =
  | { requestId: string; schemaVersion: number; op: 'generate'; payload: unknown }
  | { requestId: string; schemaVersion: number; op: 'analyse'; payload: unknown };

const post = (msg: unknown) => {
  (self as unknown as { postMessage: (m: unknown) => void }).postMessage(msg);
};

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  if (!req || typeof req !== 'object') return;
  const requestId = req.requestId;
  if (req.schemaVersion !== WORKER_SCHEMA_VERSION) {
    post({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, ok: false, error: { code: 'SCHEMA_MISMATCH', message: 'Worker schema version mismatch.' } });
    return;
  }

  let payloadSize = 0;
  try {
    payloadSize = JSON.stringify(req.payload ?? null).length;
  } catch {
    payloadSize = MAX_WORKER_PAYLOAD_BYTES + 1;
  }
  if (payloadSize > MAX_WORKER_PAYLOAD_BYTES) {
    post({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Worker payload exceeds 512 KB safety limit.' } });
    return;
  }

  try {
    if (req.op === 'generate') {
      const result = generateExercises(req.payload as Parameters<typeof generateExercises>[0]);
      post({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, ok: true, result });
    } else if (req.op === 'analyse') {
      const result = analyseAttempt(req.payload as Parameters<typeof analyseAttempt>[0]);
      post({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, ok: true, result });
    } else {
      post({ requestId, schemaVersion: WORKER_SCHEMA_VERSION, ok: false, error: { code: 'UNKNOWN_OP', message: 'Unknown worker operation.' } });
    }
  } catch (e) {
    post({
      requestId,
      schemaVersion: WORKER_SCHEMA_VERSION,
      ok: false,
      error: { code: 'WORKER_ERROR', message: e instanceof Error ? e.message : 'Worker failed.' },
    });
  }
});
