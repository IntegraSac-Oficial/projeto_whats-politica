# Script PowerShell para iniciar Cloudflare Tunnel para Meta API WhatsApp
# Uso: .\scripts\start-cloudflare.ps1 [PORTA]

param(
    [int]$Port = 8080
)

Write-Host "🚀 Iniciando Cloudflare Tunnel para porta $Port..." -ForegroundColor Green
Write-Host ""
Write-Host "⚠️  IMPORTANTE:" -ForegroundColor Yellow
Write-Host "   1. Copie a URL 'https://...trycloudflare.com' que aparecerá abaixo" -ForegroundColor Yellow
Write-Host "   2. Configure no Facebook Developers:" -ForegroundColor Yellow
Write-Host "      Callback URL: https://SUA_URL.trycloudflare.com/webhook/meta" -ForegroundColor Yellow
Write-Host "      Verify Token: helpchats" -ForegroundColor Yellow
Write-Host ""
Write-Host "Pressione Ctrl+C para parar o tunel" -ForegroundColor Gray
Write-Host ""

# Verificar se cloudflared está instalado
$cloudflaredPath = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cloudflaredPath) {
    Write-Host "❌ cloudflared não encontrado!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Instale o cloudflared:" -ForegroundColor Yellow
    Write-Host "  1. Baixe em: https://github.com/cloudflare/cloudflared/releases" -ForegroundColor Yellow
    Write-Host "  2. Ou use: choco install cloudflared" -ForegroundColor Yellow
    Write-Host "  3. Ou use: scoop install cloudflared" -ForegroundColor Yellow
    exit 1
}

# Iniciar Cloudflare Tunnel
Write-Host "✅ cloudflared encontrado, iniciando túnel..." -ForegroundColor Green
Write-Host ""

cloudflared tunnel --url http://localhost:$Port

