# Script PowerShell para compilar o serviço WhatsMeow

Write-Host "🔨 Compilando serviço WhatsMeow..." -ForegroundColor Cyan

# Build via Docker
docker compose -f ..\services-dev.yml build whatsmeow-service

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Compilação concluída com sucesso!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Para iniciar o serviço, execute:" -ForegroundColor Yellow
    Write-Host "  docker compose -f ..\services-dev.yml up -d whatsmeow-service" -ForegroundColor White
    Write-Host ""
    Write-Host "Para ver os logs:" -ForegroundColor Yellow
    Write-Host "  docker compose -f ..\services-dev.yml logs -f whatsmeow-service" -ForegroundColor White
} else {
    Write-Host "❌ Erro na compilação. Verifique os logs acima." -ForegroundColor Red
    exit 1
}

