# Script simplificado - Cloudflare Tunnel
param([int]$Port = 8080)

$tempDir = "$env:TEMP\cloudflared"
$exePath = "$tempDir\cloudflared.exe"

if (-not (Test-Path $tempDir)) {
    New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
}

if (-not (Test-Path $exePath)) {
    Write-Host "Baixando cloudflared..." -ForegroundColor Cyan
    $url = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
    Invoke-WebRequest -Uri $url -OutFile $exePath -UseBasicParsing
}

Write-Host ""
Write-Host "Copie a URL que aparecer abaixo e configure no Facebook:" -ForegroundColor Yellow
Write-Host "Callback URL: https://SUA_URL.trycloudflare.com/webhook/meta" -ForegroundColor Yellow
Write-Host "Verify Token: helpchats" -ForegroundColor Yellow
Write-Host ""

& $exePath tunnel --url http://localhost:$Port

