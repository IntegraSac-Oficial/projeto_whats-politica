# Script de Deploy TTS para Produção (Windows)
# Uso: .\deploy-tts.ps1

$ErrorActionPreference = "Stop"

Write-Host "🚀 Iniciando deploy do TTS em produção..." -ForegroundColor Cyan
Write-Host ""

function Print-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Print-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Print-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# 1. Verificar se docker-compose existe
try {
    docker-compose --version | Out-Null
    Print-Success "Docker Compose encontrado"
} catch {
    Print-Error "docker-compose não encontrado. Instale o Docker Compose primeiro."
    exit 1
}

# 2. Verificar se o arquivo docker-compose.yml existe
if (-not (Test-Path "docker-compose.yml")) {
    Print-Error "docker-compose.yml não encontrado no diretório atual"
    exit 1
}

Print-Success "docker-compose.yml encontrado"

# 3. Fazer backup do banco (opcional)
$backup = Read-Host "Deseja fazer backup do banco antes? (s/N)"
if ($backup -match "^[Ss]$") {
    Write-Host "📦 Fazendo backup do banco..." -ForegroundColor Cyan
    $backupFile = "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
    docker-compose exec -T postgres pg_dump -U postgres helpchats > $backupFile
    Print-Success "Backup criado: $backupFile"
}

# 4. Parar o backend
Write-Host ""
Write-Host "🛑 Parando o backend..." -ForegroundColor Cyan
docker-compose stop backend

# 5. Rebuildar o container
Write-Host ""
Write-Host "🔨 Rebuilding backend container..." -ForegroundColor Cyan
docker-compose build --no-cache backend

Print-Success "Container rebuilded"

# 6. Executar migrations
Write-Host ""
Write-Host "📊 Executando migrations..." -ForegroundColor Cyan
docker-compose up -d postgres redis rabbitmq
Start-Sleep -Seconds 5
docker-compose run --rm backend npm run db:migrate

Print-Success "Migrations executadas"

# 7. Reiniciar o backend
Write-Host ""
Write-Host "🔄 Reiniciando backend..." -ForegroundColor Cyan
docker-compose up -d backend

Print-Success "Backend reiniciado"

# 8. Verificar logs
Write-Host ""
Write-Host "📋 Verificando logs (aguarde 10 segundos)..." -ForegroundColor Cyan
Start-Sleep -Seconds 10
docker-compose logs --tail=50 backend | Select-String -Pattern "tts|piper|conectado" -CaseSensitive:$false

# 9. Testar se o Piper está disponível
Write-Host ""
Write-Host "🧪 Testando Piper TTS..." -ForegroundColor Cyan
try {
    docker-compose exec -T backend sh -c "python3 -c 'from piper import PiperVoice; print(\"Piper OK\")'"
    Print-Success "Piper está funcionando"
} catch {
    Print-Error "Erro ao testar Piper"
}

# 10. Verificar modelos
Write-Host ""
Write-Host "📁 Verificando modelos baixados..." -ForegroundColor Cyan
docker-compose exec -T backend ls -lh /backend/piper-models/

# Finalização
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Print-Success "Deploy concluído!"
Write-Host ""
Write-Host "📝 Próximos passos:" -ForegroundColor Yellow
Write-Host "   1. Acesse Administração → Configurações → TTS"
Write-Host "   2. Configure o provedor (Piper/OpenAI/Azure)"
Write-Host "   3. Habilite TTS nos nodes do FlowBuilder"
Write-Host ""
Write-Host "📖 Documentação completa: DEPLOYMENT_TTS.md" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
