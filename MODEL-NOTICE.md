# Local model and runtime

- Quantized ONNX conversion: [Xenova/all-MiniLM-L6-v2 at revision 751bff3](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9), Apache 2.0.
- Original sentence model: [sentence-transformers/all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), Apache 2.0.
- [Apache License, Version 2.0](LICENSE-MODEL-APACHE-2.0.txt).
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), MIT. See the notices delivered with the npm dependency.

The app runs MiniLM in a local Web Worker. It compares English clip observations and creator messages with examples. The model weights are used without additional training. The example sets, templates and workflow rules are application code.
