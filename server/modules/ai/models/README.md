# CNN Outfit Recommender Model Directory

Place your trained exported ONNX model file here:
`server/modules/ai/models/outfit_cnn.onnx`

- While `outfit_cnn.onnx` is not present, `outfitRecommender.js` automatically runs in `cnn-placeholder-embeddings` mode using color-harmony, category complementarity, and 16-D style cosine similarity so the API and UI work out-of-the-box.
- Once `outfit_cnn.onnx` is added here (and `onnxruntime-node` is installed), `getModelStatus()` automatically switches to `cnn-onnx` mode.
