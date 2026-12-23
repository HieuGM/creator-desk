import { createWriteStream } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtimeFolder = join(root, 'public', 'runtime');
const dependencies = createRequire(join(root, 'package.json'));
const runtimeDist = dirname(dependencies.resolve('onnxruntime-web'));
const models = [
  {
    id: 'Xenova/all-MiniLM-L6-v2',
    revision: '751bff37182d3f1213fa05d7196b954e230abad9',
    files: ['config.json', 'tokenizer_config.json', 'tokenizer.json', 'onnx/model_quantized.onnx'],
  },
  {
    id: 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA',
    revision: '5b6682c7c9df18f004bfb7e635cba3f3d98537d8',
    files: ['config.json', 'generation_config.json', 'tokenizer_config.json', 'tokenizer.json', 'onnx/model_quantized.onnx'],
  },
];

async function download({ id, revision }, file) {
  const target = join(root, 'public', 'models', id, file);
  const existing = await stat(target).catch(() => null);
  if (existing?.isFile() && existing.size > 0) return;
  const temporary = `${target}.download`;
  await mkdir(dirname(target), { recursive: true });
  try {
    const url = `https://huggingface.co/${id}/resolve/${revision}/${file}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(180_000) });
    if (!response.ok) throw new Error(`${id}/${file}: download returned ${response.status}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

await mkdir(runtimeFolder, { recursive: true });
await Promise.all([
  ...['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']
    .map((file) => copyFile(join(runtimeDist, file), join(runtimeFolder, file))),
  ...models.flatMap((model) => model.files.map((file) => download(model, file))),
]);

const license = await readFile(join(root, 'MODEL-NOTICE.md'));
await writeFile(join(root, 'public', 'model-notice.md'), license);
await copyFile(join(root, 'LICENSE-MODEL-APACHE-2.0.txt'), join(root, 'public', 'LICENSE-MODEL-APACHE-2.0.txt'));
console.log('Local screening and drafting models are ready.');
