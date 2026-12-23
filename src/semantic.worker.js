import { AutoModel, BertTokenizer, env, FeatureExtractionPipeline } from '@huggingface/transformers';

const examples = [
  ['Study routine', 'A university student breaks down a study routine for finals, revises for an exam, or shows their organization and productivity habits.', true],
  ['Practice and recall', 'A student makes flashcards, quizzes themselves, turns lecture slides into practice questions and explains an active recall technique.', true],
  ['Campus life', 'A student films everyday college life between classes and shows their real workspace, course notes or study desk.', true],
  ['Fitness content', 'A gym workout montage shows lifting, exercises, gym equipment and fitness routines without course material.', false],
  ['General lifestyle content', 'A creator makes short fashion, food, entertainment or general lifestyle videos without a student or study focus.', false],
];
let setup;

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
  const references = (await encode(examples.map(([, text]) => text), { pooling: 'mean', normalize: true })).tolist();
  return { encode, references };
}

self.onmessage = async ({ data: { clips, base } }) => {
  try {
    setup ??= load(base);
    const { encode, references } = await setup;
    const result = {};
    for (const { id, text } of clips) {
      const [clip] = (await encode(text, { pooling: 'mean', normalize: true })).tolist();
      const ranked = references.map((reference, index) => ({
        label: examples[index][0],
        aligned: examples[index][2],
        similarity: reference.reduce((dotProduct, value, dimension) => dotProduct + value * clip[dimension], 0),
      })).sort((left, right) => right.similarity - left.similarity);
      const first = ranked[0];
      const competingSide = ranked.find((candidate) => candidate.aligned !== first.aligned);
      result[id] = first.similarity >= .32 && first.similarity - competingSide.similarity >= .05
        ? { label: first.label, aligned: first.aligned }
        : null;
      self.postMessage({ progress: Object.keys(result).length, total: clips.length });
    }
    self.postMessage({ result });
  } catch (error) {
    console.warn('Local clip model unavailable', error);
    self.postMessage({ unavailable: true });
  }
};
