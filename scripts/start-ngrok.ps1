# Script PowerShell para iniciar ngrok para Meta API WhatsApp
# Uso: .\scripts\start-ngrok.ps1 [PORTA]

param(
    [int]$Port = 8080
)

Write-Host "🚀 Iniciando ngrok para porta $Port..." -ForegroundColor Green
Write-Host ""
Write-Host "⚠️  IMPORTANTE:" -ForegroundColor Yellow
Write-Host "   1. Copie a URL 'Forwarding' que aparecerá abaixo" -ForegroundColor Yellow
Write-Host "   2. Configure no Facebook Developers:" -ForegroundColor Yellow
Write-Host "      Callback URL: https://SUA_URL.ngrok-free.app/webhook/meta" -ForegroundColor Yellow
Write-Host "      Verify Token: helpchats" -ForegroundColor Yellow
Write-Host ""
Write-Host "📊 Interface web do ngrok: http://127.0.0.1:4040" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pressione Ctrl+C para parar o ngrok" -ForegroundColor Gray
Write-Host ""

# Verificar se ngrok está instalado
$ngrokPath = Get-Command ngrok -ErrorAction SilentlyContinue
if (-not $ngrokPath) {
    Write-Host "❌ ngrok não encontrado!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Instale o ngrok:" -ForegroundColor Yellow
    Write-Host "  1. Baixe em: https://ngrok.com/download" -ForegroundColor Yellow
    Write-Host "  2. Ou use: choco install ngrok" -ForegroundColor Yellow
    Write-Host "  3. Configure authtoken: ngrok config add-authtoken SEU_TOKEN" -ForegroundColor Yellow
    exit 1
}

# Iniciar ngrok
Write-Host "✅ ngrok encontrado, iniciando túnel..." -ForegroundColor Green
Write-Host ""

ngrok http $Port

