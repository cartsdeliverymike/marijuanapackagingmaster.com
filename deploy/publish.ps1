param(
    [string]$Message = "",
    [switch]$NoPush
)

$ErrorActionPreference = "Stop"

# Move to repository root (parent of deploy/)
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RepoRoot

Write-Host "==> Working directory: $RepoRoot" -ForegroundColor Cyan

# Ensure this folder is a git repository
git rev-parse --is-inside-work-tree *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Not a git repository. Please run 'git init -b main' first." -ForegroundColor Red
    exit 1
}

# Ensure origin remote is configured when pushing
if (-not $NoPush) {
    $originUrl = git remote get-url origin 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($originUrl)) {
        Write-Host "[ERROR] GitHub remote 'origin' is not configured yet. Run: git remote add origin <REPO_URL>" -ForegroundColor Red
        exit 1
    }
    Write-Host "==> Remote origin: $originUrl" -ForegroundColor Cyan
}

# Step 1: TypeScript type check
Write-Host "==> Running TypeScript check (npx tsc --noEmit)..." -ForegroundColor Yellow
& npx.cmd tsc --noEmit
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] TypeScript check failed. Publish aborted." -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 2: Production build
Write-Host "==> Running production build (npm run build)..." -ForegroundColor Yellow
& npm.cmd run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Production build failed. Publish aborted." -ForegroundColor Red
    exit $LASTEXITCODE
}

# Step 3: Stage changes and check if there is anything to commit
& git add -A
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] 'git add -A' failed." -ForegroundColor Red
    exit $LASTEXITCODE
}

& git diff --cached --quiet
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Nothing to publish. Working tree matches HEAD." -ForegroundColor Green
    exit 0
}

# Step 4: Commit staged changes
if ([string]::IsNullOrWhiteSpace($Message)) {
    $Message = "Site update $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
}
Write-Host "==> Committing: $Message" -ForegroundColor Yellow
& git commit -m $Message
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] 'git commit' failed." -ForegroundColor Red
    exit $LASTEXITCODE
}

$shortSha = (git rev-parse --short HEAD).Trim()

if ($NoPush) {
    Write-Host "[OK] Committed locally ($shortSha). Skipped push (-NoPush)." -ForegroundColor Green
    exit 0
}

# Step 5: Push to GitHub main branch (triggers VPS webhook auto-deploy)
# Sanitize malformed process-level proxy env vars (e.g. Markdown link pasted into HTTP_PROXY/HTTPS_PROXY)
foreach ($proxyVar in @("HTTP_PROXY", "HTTPS_PROXY")) {
    $val = [Environment]::GetEnvironmentVariable($proxyVar, "Process")
    if (-not [string]::IsNullOrWhiteSpace($val)) {
        if ($val.TrimStart().StartsWith("[") -or ($val -notmatch '^(https?|socks5h?|socks4a?)://')) {
            Write-Host "[WARN] Ignoring malformed $proxyVar value: $val" -ForegroundColor Yellow
            [Environment]::SetEnvironmentVariable($proxyVar, $null, "Process")
        }
    }
}

Write-Host "==> Pushing to origin/main..." -ForegroundColor Yellow
& git push origin main
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] 'git push origin main' failed. Check your GitHub credentials/network." -ForegroundColor Red
    exit $LASTEXITCODE
}

Write-Host ""
Write-Host "[SUCCESS] Pushed commit $shortSha to GitHub (origin/main)." -ForegroundColor Green
Write-Host "          VPS webhook should pull, build, and reload PM2 within 1-3 minutes." -ForegroundColor Green
Write-Host "          Check progress on server: tail -f deploy/deploy.log" -ForegroundColor Cyan
