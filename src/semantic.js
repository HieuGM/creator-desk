let worker;

export function analyzeClips(records, onProgress = () => {}) {
  const clips = records.filter((record) => record.sampleNote.trim())
    .map((record) => ({ id: record.id, text: [record.sampleTitle, record.sampleNote].filter(Boolean).join('. ') }));
  if (!clips.length) return Promise.resolve({});

  return new Promise((resolve) => {
    let timer;
    function finish(result) {
      clearTimeout(timer);
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        if (result === null) {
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
        timer = setTimeout(() => finish(null), 60_000);
      };
      checkTimeout();
      worker.onmessage = ({ data }) => {
        if (data.progress) {
          checkTimeout();
          onProgress(data.progress, data.total);
        } else {
          finish(data.unavailable ? null : data.result);
        }
      };
      worker.onerror = () => finish(null);
      worker.postMessage({ clips, base: new URL(import.meta.env.BASE_URL, document.baseURI).href });
    } catch {
      finish(null);
    }
  });
}
