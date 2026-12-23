# Local model and runtime

- Quantized ONNX conversion: [Xenova/all-MiniLM-L6-v2 at revision 751bff3](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9), Apache 2.0.
- Original sentence model: [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), Apache 2.0.
- Writing model: [HuggingFaceTB/SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct), Apache 2.0. The setup downloads the [quantized ONNX MHA export](https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX-MHA/tree/5b6682c7c9df18f004bfb7e635cba3f3d98537d8).
- [Apache License, Version 2.0](LICENSE-MODEL-APACHE-2.0.txt).
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), MIT. See the notices delivered with the npm dependency.

The app runs its two models in local Web Workers. MiniLM compares English clip notes with a small set of examples. SmolLM2 generates the opening of an invitation from the supplied observation. The model weights are used without additional training. Taxonomy, examples, lexical checks and workflow rules are application code.
