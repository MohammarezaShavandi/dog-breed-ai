# One command setup on Windows (needs Docker Desktop running).
#   .\docker-quickstart.ps1 -MlDir "C:\path\to\ml-folder"
# NOT TESTED where it was written. If a step fails, the script stops and shows which one; send me that output.
param([Parameter(Mandatory = $true)][string]$MlDir)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Step([string]$Title, [scriptblock]$Cmd) {
  Write-Host "`n=== $Title ===" -ForegroundColor Cyan
  & $Cmd
  if ($LASTEXITCODE -ne 0) { throw "Step failed: $Title" }
}

foreach ($f in 'stanford_dogs_final.keras', 'stanford_dogs_classes.txt') {
  if (-not (Test-Path (Join-Path $MlDir $f))) { throw "$f not found in $MlDir" }
}
if (-not (Test-Path (Join-Path $MlDir 'images\Images'))) { throw "Folder images\Images not found in $MlDir" }

$lines = @()
if (Test-Path .env) { $lines = @(Get-Content .env | Where-Object { $_ -notmatch '^ML_DIR=' }) }
$lines += 'ML_DIR=' + ($MlDir -replace '\\', '/')
Set-Content -Path .env -Value $lines -Encoding ascii

$model = '/ml/stanford_dogs_final.keras'; $classes = '/ml/stanford_dogs_classes.txt'; $data = '/ml/images/Images'
Step 'Build the tools image (first time downloads TensorFlow, a few GB)' { docker compose --profile tools build tools }
Step 'Re-evaluate the model on its test split' { docker compose --profile tools run --rm tools python -m keras_tools.evaluate_keras --model $model --data $data --classes $classes }
Step 'Convert to ONNX and verify against Keras' { docker compose --profile tools run --rm tools python -m keras_tools.export_onnx --model $model --data $data --classes $classes --to-backend ../backend/app/models }
Step 'Pick the breed photos' { docker compose --profile tools run --rm tools python -m breed_data.pick_breed_images --data $data }
Step 'Build and start the website' { docker compose up --build -d }
Write-Host "`nDone. Open http://localhost:8080   (stop with: docker compose down)" -ForegroundColor Green
