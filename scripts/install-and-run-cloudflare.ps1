# Script PowerShell para baixar e executar Cloudflare Tunnel automaticamente
# Uso: .\scripts\install-and-run-cloudflare.ps1 [PORTA]

param(
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Configurando Cloudflare Tunnel..." -ForegroundColor Green
Write-Host ""

# Verificar se já está instalado
$cloudflaredPath = Get-Command cloudflared -ErrorAction SilentlyContinue
if ($cloudflaredPath) {
    Write-Host "✅ cloudflared já está instalado!" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  IMPORTANTE:" -ForegroundColor Yellow
    Write-Host "   1. Copie a URL 'https://...trycloudflare.com' que aparecerá abaixo" -ForegroundColor Yellow
    Write-Host "   2. Configure no Facebook Developers:" -ForegroundColor Yellow
    Write-Host "      Callback URL: https://SUA_URL.trycloudflare.com/webhook/meta" -ForegroundColor Yellow
    Write-Host "      Verify Token: helpchats" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Pressione Ctrl+C para parar o tunel" -ForegroundColor Gray
    Write-Host ""
    cloudflared tunnel --url http://localhost:$Port
    exit 0
}

# Criar pasta temporária
$tempDir = "$env:TEMP\cloudflared"
$exePath = "$tempDir\cloudflared.exe"

if (-not (Test-Path $tempDir)) {
    New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
}

# Verificar se já existe
if (Test-Path $exePath) {
    Write-Host "✅ cloudflared encontrado em $tempDir" -ForegroundColor Green
} else {
    Write-Host "📥 Baixando cloudflared..." -ForegroundColor Cyan
    
    $downloadUrl = "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
    $downloadPath = "$tempDir\cloudflared-download.exe"
    
    try {
        Invoke-WebRequest -Uri $downloadUrl -OutFile $downloadPath -UseBasicParsing
        Move-Item -Path $downloadPath -Destination $exePath -Force
        Write-Host "✅ Download concluído!" -ForegroundColor Green
    } catch {
        Write-Host "❌ Erro ao baixar cloudflared: $_" -ForegroundColor Red
        Write-Host ""
        Write-Host "Baixe manualmente:" -ForegroundColor Yellow
        Write-Host "  1. Acesse: https://github.com/cloudflare/cloudflared/releases/latest" -ForegroundColor Yellow
        Write-Host "  2. Baixe: cloudflared-windows-amd64.exe" -ForegroundColor Yellow
        Write-Host "  3. Renomeie para: cloudflared.exe" -ForegroundColor Yellow
        Write-Host "  4. Coloque em: $tempDir" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""
Write-Host "⚠️  IMPORTANTE:" -ForegroundColor Yellow
Write-Host "   1. Copie a URL 'https://...trycloudflare.com' que aparecerá abaixo" -ForegroundColor Yellow
Write-Host "   2. Configure no Facebook Developers:" -ForegroundColor Yellow
Write-Host "      Callback URL: https://SUA_URL.trycloudflare.com/webhook/meta" -ForegroundColor Yellow
Write-Host "      Verify Token: helpchats" -ForegroundColor Yellow
Write-Host ""
Write-Host "Pressione Ctrl+C para parar o tunel" -ForegroundColor Gray
Write-Host ""

# Executar cloudflared
& $exePath tunnel --url http://localhost:$Port

