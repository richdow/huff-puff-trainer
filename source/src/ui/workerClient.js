/* Starts the bundled Web Worker (inlined as a Blob by the build) and wraps jobs in promises. */
let worker = null, seq = 0; const jobs = new Map();
function get() {
  if (worker) return worker;
  const src = (typeof window !== 'undefined' && window.__WORKER_SRC__) || '';
  worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  worker.onmessage = (e) => { const j = jobs.get(e.data.job); if (!j) return; if (e.data.type === 'progress') j.onProgress && j.onProgress(e.data); else { jobs.delete(e.data.job); e.data.type === 'error' ? j.reject(new Error(e.data.error)) : j.resolve(e.data.result); } };
  return worker;
}
export function runJob(msg, onProgress) { return new Promise((resolve, reject) => { const job = ++seq; jobs.set(job, { resolve, reject, onProgress }); get().postMessage({ ...msg, job }); }); }
export function cancelAll() { if (worker) { worker.terminate(); worker = null; for (const j of jobs.values()) j.reject(new Error('cancelled')); jobs.clear(); } }
