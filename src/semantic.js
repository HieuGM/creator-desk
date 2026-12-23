let worker;
let tail = Promise.resolve();

export function analyzeClips(records, onProgress = () => {}) {
  const clips = records.filter((record) => record.sampleNote.trim())
    .map((record) => ({ id: record.id, text: [record.sampleTitle, record.sampleNote].filter(Boolean).join('. ') }));
  if (!clips.length) return Promise.resolve({});

  return enqueue({ task: 'clips', clips }, onProgress);
}

export function selectEvidence(options) {
  return options.length ? enqueue({ task: 'evidence', options }) : Promise.resolve(null);
}

export function classifyReply(text) {
  return enqueue({ task: 'reply', text });
}

function enqueue(job, onProgress = () => {}) {
  tail = tail.then(() => send(job, onProgress));
  return tail;
}

function send(job, onProgress) {
  return new Promise((resolve) => {
    let timer;
    function finish(result, reset = false) {
      clearTimeout(timer);
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        if (reset) {
          worker.terminate();
          worker = undefined;
        }
      }
      resolve(result);
    }
    try {
      worker ??= new Worker(new URL('./semantic.worker.js', import.meta.url), { type: 'module' });
      const checkTimeout = () => {
        clearTimeout(timer);
        timer = setTimeout(() => finish(null, true), 45_000);
      };
      checkTimeout();
      worker.onmessage = ({ data }) => {
        if (data.progress) {
          checkTimeout();
          onProgress(data.progress, data.total);
        } else {
          finish(data.unavailable ? null : data.result, data.unavailable);
        }
      };
      worker.onerror = () => finish(null, true);
      worker.postMessage({ ...job, base: new URL(import.meta.env.BASE_URL, document.baseURI).href });
    } catch {
      finish(null, true);
    }
  });
}
