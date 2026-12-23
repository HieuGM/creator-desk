import { AutoModelForCausalLM, env, PreTrainedTokenizer, TextGenerationPipeline } from '@huggingface/transformers';
import { draftPrompts, openingFromCitation, validateOpening } from './drafting.js';

const modelId = 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA';
let runtime;

async function load(base) {
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = new URL('models/', base).href;
  env.backends.onnx.wasm.wasmPaths = new URL('runtime/', base).href;
  env.backends.onnx.wasm.numThreads = 1;
  const read = async (file) => {
    const response = await fetch(new URL(`models/${modelId}/${file}`, base));
    if (!response.ok) throw new Error(`Could not load ${file} (${response.status}).`);
    return response.json();
  };
  const [vocabulary, tokenizerConfig, model] = await Promise.all([
    read('tokenizer.json'), read('tokenizer_config.json'),
    AutoModelForCausalLM.from_pretrained(modelId, {
      dtype: 'q8', device: 'wasm',
      progress_callback: ({ status, file, progress }) => {
        if (status === 'progress' && file?.endsWith('.onnx') && Number.isFinite(progress)) {
          self.postMessage({ phase: 'loading', percent: Math.floor(progress) });
        }
      },
    }),
  ]);
  const tokenizer = new PreTrainedTokenizer(vocabulary, tokenizerConfig);
  const generator = new TextGenerationPipeline({ task: 'text-generation', model, tokenizer });
  return { generator, tokenizer, model };
}

async function selectEvidence(model, tokenizer, options) {
  const letters = ['A', 'B', 'C'];
  const numbered = options.map((item, index) => `${letters[index]}. ${item.text}`).join('\n');
  const prompt = `Choose the evidence most useful for a friendly invitation to create study videos. Answer A, B, or C only.\n${numbered}\nAnswer:`;
  const encoded = tokenizer(prompt);
  const output = await model(encoded);
  const { logits } = output;
  const vocabulary = logits.dims.at(-1);
  const offset = logits.data.length - vocabulary;
  const scores = options.map((_, index) => {
    const token = tokenizer.encode(` ${letters[index]}`, { add_special_tokens: false })[0];
    return logits.data[offset + token];
  });
  for (const tensor of Object.values(output)) tensor?.dispose?.();
  for (const tensor of Object.values(encoded)) tensor?.dispose?.();
  const best = scores.indexOf(Math.max(...scores));
  return options[best];
}

self.onmessage = async ({ data: { evidence, options, base } }) => {
  try {
    runtime ??= load(base);
    const { generator, tokenizer, model } = await runtime;
    self.postMessage({ phase: 'generating' });
    const prefix = 'I liked how you';
    for (const messages of draftPrompts(evidence)) {
      const prompt = tokenizer.apply_chat_template(messages, { tokenize: false, add_generation_prompt: true }) + prefix;
      const [answer] = await generator(prompt, { max_new_tokens: 30, do_sample: false, repetition_penalty: 1.05, return_full_text: false });
      const opening = validateOpening(prefix + answer.generated_text, evidence);
      if (opening) {
        self.postMessage({ phase: 'done', draft: { opening, mode: 'generated' } });
        return;
      }
    }
    const citation = options.length ? await selectEvidence(model, tokenizer, options) : null;
    self.postMessage({
      phase: 'done',
      draft: citation ? { opening: openingFromCitation(citation), mode: 'citation', citation: citation.text } : null,
    });
  } catch (error) {
    runtime = undefined;
    console.warn('Local outreach model unavailable', error);
    self.postMessage({ phase: 'error' });
  }
};
