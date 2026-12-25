# Model and dataset selection

> **Update 2:** the project now uses **EfficientNet-B0**, which is the recommendation made below. The note that follows describes the earlier Keras MobileNetV2 run and is kept for the comparison.
>
> **Update 1 (earlier):** the project used your existing Keras MobileNetV2 model instead of training EfficientNet-B0. The analysis below is kept because it
> explains the alternatives. Facts about the model you actually have (from your notebook and `.keras` file): 2,616,760 parameters, 96 x 96 input,
> two-stage training (head, then last 20 backbone layers), notebook-reported test accuracy 63.91 % on a random 15 % split. Its 96-pixel input is
> the most likely ceiling on accuracy; a 224-pixel model would cost more compute per request, and how much accuracy it would gain was not measured.

Everything below is either (a) a published figure with its source, (b) simple arithmetic on those figures, or
(c) a reasoned judgement that is labelled as such. **Nothing here was measured on this project's data yet.**

## 1. Candidate architectures

ImageNet-1K figures are the published torchvision numbers for single-crop evaluation
(https://docs.pytorch.org/vision/stable/models.html). They describe the *pretrained backbone on ImageNet*, not
accuracy on Stanford Dogs.

| Architecture | Params | GFLOPs | ImageNet top-1 | FP32 weights (params x 4 B, approx.) |
|---|---|---|---|---|
| MobileNetV3-Large | 5.5M | 0.22 | 74.04 (V1) / 75.27 (V2 weights) | ~22 MB |
| EfficientNet-B0 | 5.3M | 0.39 | 77.69 | ~21 MB |
| EfficientNet-B1 | 7.8M | 0.69 | 78.64 (V1) / 79.84 (V2 weights) | ~31 MB |
| ResNet50 | 25.6M | not retrieved | 76.13 (V1 weights) | ~102 MB |
| ConvNeXt-Tiny | 28.6M | 4.46 | 82.52 | ~114 MB |
| ViT-B/16 | 86.6M | 17.56 | 81.07 | ~346 MB |

Derived ratios (arithmetic on the table): ConvNeXt-Tiny needs ~11x the compute of EfficientNet-B0 for +4.8
ImageNet points; ViT-B/16 needs ~45x the compute and ~16x the parameters for +3.4 points.

Training time and CPU/GPU inference latency per model were **not measured** (no GPU and no PyTorch in the
environment where this was written). GFLOPs is only a proxy. `python -m src.export` measures real ONNX-Runtime
CPU latency for whichever model you train.

## 2. Recommendation: EfficientNet-B0 (default), ConvNeXt-Tiny as the accuracy-first alternative

Why EfficientNet-B0 for a web product:
- Smallest compute among the models above that still reaches the high-70s on ImageNet; ~21 MB of weights keeps
  Docker images, cold starts and Git storage small (no Git LFS needed).
- Transfer learning works well here: ImageNet-1K already contains many dog-breed classes, so the pretrained
  features are directly relevant. A small model is usually enough to fine-tune for 120 breeds. (Judgement, to be
  confirmed by the measured test accuracy.)
- Runs on a free/low-cost CPU instance through ONNX Runtime; no GPU assumed at serving time.

Why not the others:
- MobileNetV3-Large: similar size, lower ImageNet accuracy; pick it only if latency on very weak hardware is
  the binding constraint.
- ResNet50: ~5x the parameters of B0 and lower ImageNet accuracy than B0 with its original weights (76.13 vs 77.69). Its newer V2 weights score higher; I did not retrieve that figure, and it would still be ~5x the size.
- ConvNeXt-Tiny: the strongest candidate on accuracy; the cost is ~114 MB of weights (needs Git LFS or external
  storage) and ~11x compute. Choose it if a measured gap on Stanford Dogs justifies the hosting cost.
- ViT-B/16: heavy, and fine-tuning it on ~12k training images is a poorer fit than a convnet of this size.

How to verify the choice on your data (config change only):
```
# in configs/training_config.yaml set model.arch, then
python -m src.train && python -m src.evaluate && python -m src.export
```
Run it for `efficientnet_b0` and `convnext_tiny`, compare `artifacts/reports/model_report.md`, keep the better trade-off.

## 3. Dataset: Stanford Dogs

Verified facts (TensorFlow Datasets catalog and the dataset homepage http://vision.stanford.edu/aditya86/ImageNetDogs/main.html):
- 120 breeds, 20,580 images, official split of 12,000 train / 8,580 test.
- Built from ImageNet images; class labels and bounding boxes provided.
- Download size about 778 MiB.

Why it fits: the standard fine-grained dog-breed benchmark, reliable labels, official split, manageable size.
I did not evaluate other datasets in depth.

Caveats you should know about:
1. **Licence / usage.** The sources I checked give no separate licence for Stanford Dogs. The images come from
   ImageNet, whose terms of access (https://image-net.org/download) restrict use to non-commercial research and
   educational purposes. Treat the dataset, and models trained on it, as non-commercial unless you confirm
   otherwise with the dataset authors. That is fine for a portfolio; it matters for a commercial product.
2. **Pretraining overlap.** The backbone is pretrained on ImageNet-1K and Stanford Dogs images were taken from
   ImageNet, so some test images may have been seen during pretraining. Reported test accuracy is therefore
   likely optimistic relative to unseen real-world photos. I have not quantified the overlap. The website's
   Limitations section should say this.
3. **Class balance.** Not stated here on purpose: `splits_summary.json` records the real per-class counts when
   you run training, and the website shows those.
4. **Closed set.** 120 classes. Mixed breeds, puppies in odd poses, non-dogs and breeds outside the 120 will
   still receive one of the 120 labels; the API's `low_confidence` flag is only a rough guard.

## 4. Leakage controls implemented

- Test = the official test list, never used by `train.py`; `evaluate.py` is the only reader.
- Validation = stratified slice of the official train list, seeded.
- Splits are asserted disjoint by path and by file name; an md5 pass rejects byte-identical files across splits
  (exact duplicates only, not near-duplicates).
- One shared `splits.json` is reused by training, evaluation and export, so the same split is used everywhere.
