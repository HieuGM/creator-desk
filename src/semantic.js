let worker;

export function analyzeClips(records) {
  const clips = records.filter((record) => record.sampleTitle.trim() && record.sampleNote.trim())
    .map((record) => ({ id: record.id, text: `${record.sampleTitle}. ${record.sampleNote}` }));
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
      timer = setTimeout(() => finish(null), 30_000);
      worker.onmessage = ({ data }) => finish(data.unavailable ? null : data.result);
      worker.onerror = () => finish(null);
      worker.postMessage({ clips, base: new URL(import.meta.env.BASE_URL, document.baseURI).href });
    } catch {
      finish(null);
    }
  });
}
