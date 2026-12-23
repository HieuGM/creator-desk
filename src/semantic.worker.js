import { AutoModel, BertTokenizer, env, FeatureExtractionPipeline } from '@huggingface/transformers';
import { clipExamples, decisiveMatch, replyExamples } from './signals.js';

let setup, clipReferences, replyReferences;

async function load(base) {
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = new URL('models/', base).href;
  env.backends.onnx.wasm.wasmPaths = new URL('runtime/', base).href;
  env.backends.onnx.wasm.numThreads = 1;
  const modelId = 'Xenova/all-MiniLM-L6-v2';
  const tokenizerFile = async (name) => {
    const response = await fetch(new URL(`models/${modelId}/${name}`, base));
    if (!response.ok) throw new Error(`Could not load ${name} (${response.status}).`);
    return response.json();
  };
  const [model, vocabulary, tokenizerConfig] = await Promise.all([
    AutoModel.from_pretrained(modelId, { dtype: 'q8', device: 'wasm' }),
    tokenizerFile('tokenizer.json'),
    tokenizerFile('tokenizer_config.json'),
  ]);
  const tokenizer = new BertTokenizer(vocabulary, tokenizerConfig);
  const encode = new FeatureExtractionPipeline({ task: 'feature-extraction', model, tokenizer });
  return async (text) => (await encode(text, { pooling: 'mean', normalize: true })).tolist();
}

self.onmessage = async ({ data: { task, clips, options, text, base } }) => {
  try {
    if (!setup) self.postMessage({ phase: 'loading-model' });
    setup ??= load(base);
    const vectorize = await setup;
    self.postMessage({ phase: 'model-ready' });
    if (task === 'reply') {
      replyReferences ??= await vectorize(replyExamples.map(([, example]) => example));
      const [vector] = await vectorize(text);
      const match = decisiveMatch(vector, replyReferences, replyExamples, .32, .045);
      self.postMessage({ result: match?.label ?? 'review' });
      return;
    }
    clipReferences ??= await vectorize(clipExamples.map(([, example]) => example));
    if (task === 'evidence') {
      const vectors = await vectorize(options);
      const matches = vectors.map((vector, index) => ({
        ...decisiveMatch(vector, clipReferences, clipExamples, .32, .045), index,
      })).filter((match) => match.group).sort((a, b) => b.similarity - a.similarity);
      const best = matches[0];
      self.postMessage({ result: best ? { index: best.index, label: best.label } : null });
      return;
    }
    const result = {};
    for (const { id, text } of clips) {
      const [vector] = await vectorize(text);
      const match = decisiveMatch(vector, clipReferences, clipExamples, .32, .05);
      result[id] = match ? { label: match.label, aligned: match.group } : null;
      self.postMessage({ progress: Object.keys(result).length, total: clips.length });
    }
    self.postMessage({ result });
  } catch (error) {
    console.warn('Local model unavailable', error);
    self.postMessage({ unavailable: true });
  }
};
