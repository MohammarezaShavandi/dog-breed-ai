# Verification status

What has been checked, and how. Update this file as you run things on your machine.

| Part | State |
|---|---|
| Training-run facts (epochs, curves, parameters, architecture, notebook test accuracy) | Parsed from the notebook and `.keras` file by `ai_model/keras_tools/import_notebook_run.py`. Nothing typed by hand. |
| Independent test metrics, confusion matrix, duplicate audit | Produced by `keras_tools/evaluate_keras.py` on a machine with TensorFlow and the dataset. Not produced until you run it. |
| ONNX model | Produced and verified against Keras by `keras_tools/export_onnx.py`. Not produced until you run it. |
| Backend services (validation, TensorFlow-exact preprocessing, ONNX Runtime inference) | Unit-tested with real ONNX Runtime on a synthetic model. |
| Backend HTTP routes | Covered by `backend/tests/test_routes.py`, which the CI workflow runs (it was never executed before CI existed). |
| Frontend | Type-checked; the Python-to-TypeScript report contract is checked. CI runs `npm run build`. Visual design and animations were never inspected by me in a browser. |
| Breed profiles (120) | Written from general knowledge, not individually verified against breed-club sources. A test guarantees they match the model's 120 labels. |
| Breed photos | Chosen from the local dataset by `breed_data/pick_breed_images.py`; not committed by default (licence). |
| SEO (meta, JSON-LD, static page shells, sitemap) | Tested on a synthetic build output, not in Search Console. |
| Docker (compose, Dockerfiles, nginx, quickstart script) | Written; the compose YAML parses. Never built or run by me. |
| Hugging Face Space / Vercel deployment | Instructions in DEPLOY.md, untested. |
| Bilingual site (English `/`, Persian `/fa/`) | All text lives in two JSON dictionaries checked for identical keys and placeholders (`npm run check:i18n`); translation keys are type-checked. The Persian was written by the project assistant, not a native editor. Right-to-left layout was never viewed in a browser. |
| Breed profiles (120, English + Persian, with energy/grooming/living ratings) | Written from general knowledge, not individually verified. A test checks every model class has a complete profile in both languages. |
| EfficientNet-B0 explanation on the Model page | Static text (what the network is, compound scaling, MBConv, squeeze-and-excitation, stage table, ImageNet comparison) from the EfficientNet paper and the torchvision documentation. The numbers for *your* EfficientNet-B0 run appear only after its report is exported. |
| Animations (hero, timeline, charts, page transitions, marquee, meters) | Written and type-checked; never viewed in a browser. All respect "reduce motion". |
