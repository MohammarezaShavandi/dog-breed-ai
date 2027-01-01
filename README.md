<div align="center">

# 🐾 PawLens

**AI dog breed recognition that runs right in your browser**

### [Try the live demo](https://MohammarezaShavandi.github.io/dog-breed-ai/)

`EfficientNet-B0` · `ONNX Runtime Web` · `React` · `TypeScript` · `FastAPI`

</div>

---

Upload a photo of a dog and PawLens ranks the most likely breeds out of 120, with a confidence score for each. In the online demo the photo never leaves your device.

## Features

- **Breed detection** with the top 5 predictions and a low-confidence warning
- **120 breed pages** with temperament, care, feeding and advice for future owners
- **Model page** showing the architecture and evaluation results
- **Persian and English**, with full right-to-left support
- **Responsive design** for desktop and mobile

## Model performance

| Metric | Score |
| --- | --- |
| Top-1 accuracy | 86.7% |
| Top-5 accuracy | 98.7% |
| Test images | 3,074 |

Predictions are estimates. Mixed breeds, unusual angles and blurry photos are harder.

## Quick start

Requires Node.js 22 or newer.

```bash
cd frontend
npm install
npm run build:pages
npx vite preview --base=/dog-breed-ai/
```

Then open `http://localhost:4173/dog-breed-ai/`.

To work with the FastAPI backend instead, see [backend/README.md](backend/README.md) and [DOCKER.md](DOCKER.md).

## Project structure

```
ai_model/   training and evaluation pipeline
backend/    FastAPI inference service
frontend/   React website
docs/       model selection and project status
```

## Data and responsible use

The model was trained on **Stanford Dogs** (built from ImageNet), whose terms limit use to non-commercial research and education. Breed information is general guidance, not veterinary advice.

## Author

**Mohammadreza Shavandi**, Computer Science student at Kharazmi University

[Instagram](https://instagram.com/mohammadrezashavandi) · [Email](mailto:mohammadrezashavandi759@gmail.com)

## Copyright

© 2026 Mohammadreza Shavandi. All rights reserved. See [LICENSE](LICENSE). Third-party libraries, data and weights keep their own licences.
