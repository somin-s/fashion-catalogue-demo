# start-solene.ps1 — bring the Solène demo up on its fixed ports after a reboot.
#   App  -> http://localhost:3000   (Next.js dev; the `dev` script frees port 3000 first)
#   AI   -> http://127.0.0.1:11434  (Ollama, model llama3.2:3b per .env.local)
#
# Usage:  pwsh -ExecutionPolicy Bypass -File .\start-solene.ps1
#   or just:  .\start-solene.ps1   (from this folder)

$ErrorActionPreference = "Stop"
$proj    = $PSScriptRoot
$ollama  = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
$model   = "llama3.2:3b"

Write-Host "== Solène startup ==" -ForegroundColor Cyan

# 1. Ensure Ollama is serving on 11434 (the desktop app usually auto-starts on login).
$ollamaUp = $false
try { Invoke-RestMethod -Uri http://127.0.0.1:11434/api/tags -TimeoutSec 2 | Out-Null; $ollamaUp = $true } catch {}
if (-not $ollamaUp) {
    if (Test-Path $ollama) {
        Write-Host "Starting Ollama..." -ForegroundColor Yellow
        Start-Process -FilePath $ollama -ArgumentList "serve" -WindowStyle Hidden
        foreach ($i in 1..20) {
            Start-Sleep -Milliseconds 600
            try { Invoke-RestMethod -Uri http://127.0.0.1:11434/api/tags -TimeoutSec 2 | Out-Null; $ollamaUp = $true; break } catch {}
        }
    } else {
        Write-Host "Ollama not found at $ollama — AI features will be unavailable (storefront still runs)." -ForegroundColor Red
    }
}
if ($ollamaUp) {
    Write-Host "Ollama is up on :11434" -ForegroundColor Green
    # Warm the model so the first real request isn't a cold load.
    try {
        $body = @{ model = $model; messages = @(@{ role = "user"; content = "ready" }); stream = $false } | ConvertTo-Json -Depth 5
        Write-Host "Warming $model (first load ~a few seconds)..." -ForegroundColor Yellow
        Invoke-RestMethod -Uri http://127.0.0.1:11434/api/chat -Method Post -Body $body -ContentType "application/json" -TimeoutSec 120 | Out-Null
        Write-Host "$model warm." -ForegroundColor Green
    } catch { Write-Host "Model warm-up skipped (it will load on first request)." -ForegroundColor Yellow }
}

# 2. Start the Next.js dev server on port 3000 (foreground; Ctrl+C to stop).
Set-Location $proj
Write-Host "Starting app on http://localhost:3000 ..." -ForegroundColor Cyan
pnpm dev
