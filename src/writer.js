let worker;

export function generateOpening(evidence, options, { signal, onProgress }) {
  return new Promise((resolve, reject) => {
    let timer;
    function finish(value, error) {
      signal.removeEventListener('abort', abort);
      clearTimeout(timer);
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        if (error) {
          worker.terminate();
          worker = undefined;
        }
      }
      if (error) reject(error);
      else resolve(value);
    }
    const abort = () => finish(null, new DOMException('Draft cancelled.', 'AbortError'));
    const fail = () => finish(null, new Error('The local writing model could not finish.'));
    if (signal.aborted) { abort(); return; }
    try {
      worker ??= new Worker(new URL('./writer.worker.js', import.meta.url), { type: 'module' });
      signal.addEventListener('abort', abort, { once: true });
      timer = setTimeout(fail, 150_000);
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        if (data.phase === 'done') finish(data.draft);
        else if (data.phase === 'error') fail();
        else onProgress(data);
      };
      worker.postMessage({ evidence, options, base: new URL(import.meta.env.BASE_URL, document.baseURI).href });
    } catch {
      fail();
    }
  });
}
