import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const modelFolder = join(root, 'public', 'models', 'Xenova', 'all-MiniLM-L6-v2');
const runtimeFolder = join(root, 'public', 'runtime');
const revision = '751bff37182d3f1213fa05d7196b954e230abad9';
const base = `https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/${revision}`;
const dependencies = createRequire(join(root, 'package.json'));
const runtimeDist = dirname(dependencies.resolve('onnxruntime-web'));
const files = ['config.json', 'tokenizer_config.json', 'tokenizer.json', 'onnx/model_quantized.onnx'];

await mkdir(runtimeFolder, { recursive: true });
await Promise.all([
  ...['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']
    .map((file) => copyFile(join(runtimeDist, file), join(runtimeFolder, file))),
  ...files.map(async (file) => {
    const target = join(modelFolder, file);
    const existing = await stat(target).catch(() => null);
    if (existing?.isFile() && existing.size > 0) return;
    const response = await fetch(`${base}/${file}`, { signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw new Error(`${file}: download returned ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }),
]);

const license = await readFile(join(root, 'MODEL-NOTICE.md'));
await writeFile(join(root, 'public', 'model-notice.md'), license);
await copyFile(join(root, 'LICENSE-MODEL-APACHE-2.0.txt'), join(root, 'public', 'LICENSE-MODEL-APACHE-2.0.txt'));
console.log('Local screening model and runtime are ready.');
