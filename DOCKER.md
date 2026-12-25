# Running everything with Docker

Needs only **Docker Desktop** (Windows: WSL 2 backend). No Python, Node or npm on your PC.

> Status: these Docker files were written without Docker available, so they have **never been built or run**. The YAML parses and the
> logic was checked by hand. If any step fails, the output of `docker compose logs <service>` or the failing build step is exactly what I need.

## One command (Windows PowerShell)
```powershell
cd "C:\path\to\dog-breed-ai"
.\docker-quickstart.ps1 -MlDir "C:\path\to\ml-folder"
```
It writes `.env`, then runs, in order: build the tools image (downloads TensorFlow, a few GB, first time only), re-evaluate the model, convert it to
ONNX and verify it against Keras, pick the 120 breed photos, build and start the website. When it ends open **http://localhost:8080**.
If PowerShell refuses to run the script: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

Watch the output of step 2: `MATCHES the notebook's reported test accuracy` is good; `WARNING` means the split was not reproduced and the metrics must not be trusted.

## What runs where
| Container | Does | Port |
|---|---|---|
| `frontend` | nginx serving the built website; forwards `/api/*` to the backend (same origin, so no CORS) | 8080 |
| `backend` | FastAPI + ONNX Runtime; reads the model from `backend/app/models` (mounted, so a new model needs no rebuild) | internal 8000 |
| `tools` (only with `--profile tools`) | TensorFlow environment for evaluate / export / photo picking; reads your folder as `/ml` | none |

## Manual commands (what the script does)
```powershell
copy .env.example .env        # set ML_DIR (forward slashes)
docker compose --profile tools build tools
docker compose --profile tools run --rm tools python -m keras_tools.evaluate_keras --model /ml/stanford_dogs_final.keras --data /ml/images/Images --classes /ml/stanford_dogs_classes.txt
docker compose --profile tools run --rm tools python -m keras_tools.export_onnx --model /ml/stanford_dogs_final.keras --data /ml/images/Images --classes /ml/stanford_dogs_classes.txt --to-backend ../backend/app/models
docker compose --profile tools run --rm tools python -m breed_data.pick_breed_images --data /ml/images/Images
docker compose up --build -d
```
Daily use: `docker compose up -d` / `docker compose down`. After changing the website code or adding photos: `docker compose up --build -d`
(the photos and your `profile.ts` are baked into the frontend image). After a new model: `docker compose restart backend`.

## Checks
* http://localhost:8080/api/health should show `"status":"ok"`. A 503 `degraded` means `backend/app/models/model.onnx` is missing: the export step did not finish.
* http://localhost:8080/api/docs is the interactive API page.
* `docker compose logs backend` / `docker compose logs frontend` for errors.

## Known risks
* **tf2onnx / TensorFlow versions** in the tools image are resolved by pip at build time and may conflict; this is the likeliest failure.
* The tools image uses a newer scikit-learn than your notebook may have used. The evaluate step compares against the notebook's number and says if the split differs.
* First builds are slow and large (TensorFlow image several GB). Give Docker Desktop at least 4 GB RAM.
* Do not publish the container with the dataset photos on a public site without checking their licence (see ai_model/README.md).

## Deploying the same images
The backend image works on Hugging Face Spaces (Docker SDK, set `PORT=7860`) or Render. The frontend image can sit behind any host; for Vercel use the
`frontend` folder directly instead (see frontend/README.md) and point `VITE_API_BASE_URL` at the deployed backend.
