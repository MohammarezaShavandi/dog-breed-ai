# Publishing the project

> **Current demo:** GitHub Pages, via `.github/workflows/pages.yml` (Settings > Pages > Source: GitHub Actions). The Hugging Face Space route below is optional and a Docker Space now needs a paid plan.

## 0. Decide what "demo" means
| Level | What you do | Result |
|---|---|---|
| A. Code on GitHub | sections 1 to 3 | Recruiters read the code, README, CI badge, screenshots. No live predictions. |
| B. + live demo | A plus section 4 | A link where anyone can upload a dog photo. |
| C. (not built) fully static | would run the ONNX model inside the browser with onnxruntime-web, so GitHub Pages would be enough | No server to maintain. Needs the preprocessing reimplemented in TypeScript; ask if you want it. |

GitHub Pages alone cannot run the API (it only serves static files), which is why B uses a Hugging Face Space for the API and Vercel for the site.

## 1. Before the first push
* [ ] Run the evaluate and export steps, so `backend/app/models/` has `model.onnx` (a few MB, fine for Git), `labels.json`, `preprocessing.json`, `model_report.json`, `plots/`.
* [ ] **Photos:** `frontend/public/breeds/*` and the three home photos are ignored by `.gitignore` on purpose (Stanford Dogs terms are non-commercial). Without them the site shows name tiles. For a public demo, add photos you may redistribute under the same names, or decide you accept the risk and remove those lines. I am not a lawyer.
* [ ] `frontend/src/config/profile.ts` is public once pushed: include only what you want strangers to see.
* [ ] No secrets live in this repo (`.env` files are ignored). Never commit tokens.
* [ ] Replace `YOUR-USER/YOUR-REPO` in README.md, add screenshots to `docs/screenshots/`.

## 2. Create the repository
On github.com: New repository, **empty** (no README, licence or .gitignore, to avoid a conflicting first commit). Then, in PowerShell inside the project folder:
```powershell
git init
git add .
git status                                   # read it; nothing from datasets/, .venv, node_modules, .env should appear
git ls-files | Select-String -Pattern "\.(keras|h5|pt|pth)$|(^|/)\.env$|node_modules|public/breeds/.+\.jpg"   # must print nothing
git commit -m "Initial commit: PawLens dog breed recognition"
git branch -M main
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```
Then on GitHub: Add file > Create new file > name it `LICENSE` and use the licence picker (MIT is common for portfolio code; the data restriction in the README still applies). Add topics (machine-learning, fastapi, react, tensorflow, onnx) and a one-line description.

The **CI** workflow (`.github/workflows/ci.yml`) runs on every push: Python tests for `ai_model` and `backend` (including the HTTP route tests, which had never been run), and `npm run build` for the frontend. The first run may fail; the log shows exactly where. Send it to me.

## 3. Screenshots
Run the site, upload a real photo of your own dog, and capture: home, a prediction result, a breed page, the Model page. Save into `docs/screenshots/` and uncomment the image line in README.md.

## 4. Live demo (B)
### 4a. API on a Hugging Face Space (Docker)
Facts from the Hugging Face docs: a Docker Space is configured by a YAML block at the top of the Space's `README.md` (`sdk: docker`, optional `app_port`), and the container runs as user id 1000 (the backend Dockerfile already does).
1. huggingface.co > New Space > name `pawlens-api`, SDK **Docker**, Blank, public.
2. Settings > Access Tokens > create a token with write access.
3. ```powershell
   git clone https://huggingface.co/spaces/YOUR-HF-USER/pawlens-api space-repo
   # copy the CONTENTS of backend\ (app\, requirements.txt, Dockerfile, .dockerignore) into space-repo\
   # copy deploy\huggingface\README.md over space-repo\README.md   (it sets sdk: docker and app_port: 8000)
   cd space-repo
   git add . ; git commit -m "Deploy API" ; git push        # username = your HF user, password = the token
   ```
   If the push is rejected because `model.onnx` is too large, run `git lfs install` and `git lfs track "*.onnx"`, then `git add .gitattributes model` again (Hub limits for plain Git files can change; follow the message it prints).
4. When the Space shows Running, open `https://YOUR-HF-USER-pawlens-api.hf.space/api/health`: it must say `"status":"ok"`. A 503 `degraded` means the model files are missing from the Space.
5. Settings > Variables: `DOGAI_CORS_ORIGINS` = your Vercel URL (fill in after 4b). Free Spaces can sleep when idle, so the first request may be slow; check the current free-tier limits.

### 4b. Website on Vercel
1. vercel.com > Add New Project > import the GitHub repo.
2. **Root Directory:** `frontend`. Framework preset: Vite (the build command `npm run build` already type-checks, builds and writes the SEO pages).
3. Environment variables: `VITE_API_BASE_URL` = `https://YOUR-HF-USER-pawlens-api.hf.space` (no trailing slash), `VITE_SITE_URL` = your Vercel URL.
4. Deploy, then put the Vercel URL into the Space variable `DOGAI_CORS_ORIGINS` (4a step 5) and restart the Space.
5. Open the site, upload a photo. A "cannot reach the prediction server" message usually means CORS or a sleeping Space.

### 4c. After deploying
Add the links to README.md, submit `https://YOUR-SITE/sitemap.xml` in Google Search Console, and update docs/STATUS.md with what you actually ran.

## Everything here is untested
The GitHub, Hugging Face and Vercel steps were written from documentation and have never been run by me. If a step fails, send the exact error text.
