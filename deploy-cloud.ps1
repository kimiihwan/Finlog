param(
  [string]$Action = "deploy",
  [string]$ProjectId = "finlog-6e038"
)

$ErrorActionPreference = "Stop"

# Locate gcloud executable
$gcloudCmd = Get-Command gcloud -ErrorAction SilentlyContinue
if (-not $gcloudCmd) {
  $possiblePaths = @(
    "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd",
    "C:\Program Files (x86)\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd",
    "C:\Program Files\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"
  )
  foreach ($p in $possiblePaths) {
    if (Test-Path $p) {
      $gcloudBinDir = Split-Path $p -Parent
      $env:Path = "$gcloudBinDir;$env:Path"
      $gcloudCmd = Get-Command gcloud -ErrorAction SilentlyContinue
      break
    }
  }
}

if (-not $gcloudCmd) {
  Write-Host "[!] Google Cloud SDK (gcloud) is not installed." -ForegroundColor Yellow
  exit 1
}

$Region = "asia-northeast3"
$ServiceName = "finlog"

if (-not $ProjectId) {
  $ProjectId = (& gcloud config get-value project 2>$null)
}
if (-not $ProjectId -or $ProjectId -eq "(unset)") {
  $ProjectId = "finlog-6e038"
}

$BucketName = "$ProjectId-finlog-data"

if ($Action -eq "pull") {
  Write-Host "Pulling gs://$BucketName/db.json -> ./data/db.json ..." -ForegroundColor Cyan
  & gcloud storage cp "gs://$BucketName/db.json" "./data/db.json" --project=$ProjectId
  Write-Host "Pull complete!" -ForegroundColor Green
  exit 0
}

if ($Action -eq "push") {
  Write-Host "Pushing ./data/db.json -> gs://$BucketName/db.json ..." -ForegroundColor Cyan
  & gcloud storage cp "./data/db.json" "gs://$BucketName/db.json" --project=$ProjectId
  Write-Host "Push complete!" -ForegroundColor Green
  exit 0
}

Write-Host "=== 1. Ensuring Google Cloud APIs are enabled... ===" -ForegroundColor Cyan
& gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com storage.googleapis.com --project=$ProjectId

Write-Host "=== 2. Checking Cloud Storage bucket (gs://$BucketName)... ===" -ForegroundColor Cyan
$bucketExists = $true
try {
  & gcloud storage buckets describe "gs://$BucketName" --project=$ProjectId >$null 2>&1
  if ($LASTEXITCODE -ne 0) { $bucketExists = $false }
} catch {
  $bucketExists = $false
}

if (-not $bucketExists) {
  Write-Host "Creating bucket gs://$BucketName ($Region)..." -ForegroundColor Yellow
  & gcloud storage buckets create "gs://$BucketName" --project=$ProjectId --location=$Region --uniform-bucket-level-access
}

$remoteDbExists = $true
try {
  & gcloud storage ls "gs://$BucketName/db.json" --project=$ProjectId >$null 2>&1
  if ($LASTEXITCODE -ne 0) { $remoteDbExists = $false }
} catch {
  $remoteDbExists = $false
}

if (-not $remoteDbExists -and (Test-Path "./data/db.json")) {
  Write-Host "Uploading initial ./data/db.json to gs://$BucketName/db.json..." -ForegroundColor Yellow
  & gcloud storage cp "./data/db.json" "gs://$BucketName/db.json" --project=$ProjectId
} else {
  Write-Host "Preserving existing cloud data (gs://$BucketName/db.json)." -ForegroundColor Green
}

Write-Host "=== 2.5. Ensuring Artifact Registry repository (cloud-run-source-deploy)... ===" -ForegroundColor Cyan
$repoExists = $true
try {
  & gcloud artifacts repositories describe "cloud-run-source-deploy" --location=$Region --project=$ProjectId >$null 2>&1
  if ($LASTEXITCODE -ne 0) { $repoExists = $false }
} catch {
  $repoExists = $false
}
if (-not $repoExists) {
  Write-Host "Creating Artifact Registry repository cloud-run-source-deploy ($Region)..." -ForegroundColor Yellow
  & gcloud artifacts repositories create "cloud-run-source-deploy" --repository-format=docker --location=$Region --description="Cloud Run Source Deploy" --project=$ProjectId
}

Write-Host "=== 3. Deploying Finlog to Google Cloud Run ($Region)... ===" -ForegroundColor Cyan
& gcloud run deploy $ServiceName `
  --quiet `
  --source . `
  --project $ProjectId `
  --region $Region `
  --allow-unauthenticated `
  --execution-environment gen2 `
  --cpu 1 `
  --memory 512Mi `
  --min-instances 0 `
  --max-instances 1 `
  --set-env-vars "NODE_ENV=production,DATA_DIR=/mnt/data" `
  --add-volume "name=finlog-data,type=cloud-storage,bucket=$BucketName" `
  --add-volume-mount "volume=finlog-data,mount-path=/mnt/data"

if ($LASTEXITCODE -eq 0) {
  Write-Host "============================================================" -ForegroundColor Green
  Write-Host " Finlog Cloud Deployment Complete!" -ForegroundColor Green
  Write-Host " URL : https://ourfinlog.web.app" -ForegroundColor Yellow
  Write-Host "============================================================" -ForegroundColor Green
} else {
  Write-Host "[!] Cloud Run deployment failed." -ForegroundColor Red
  exit $LASTEXITCODE
}
