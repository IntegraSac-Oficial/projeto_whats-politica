# Script PowerShell para testar FlowBuilder - captura logs relevantes

param(
    [string]$LogFile = "logs\app.log"
)

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "🔍 ANÁLISE DE LOGS - FLOWBUILDER" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $LogFile)) {
    Write-Host "❌ Arquivo de log não encontrado: $LogFile" -ForegroundColor Red
    Write-Host "💡 Tente: .\scripts\test-flowbuilder.ps1 -LogFile 'caminho\completo\para\logs\app.log'" -ForegroundColor Yellow
    exit 1
}

# 1. Última tentativa de execução
Write-Host "📋 ÚLTIMA TENTATIVA DE EXECUÇÃO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$lastExecution = Select-String -Path $LogFile -Pattern "\[FLOWBUILDER\] Tentando executar" | Select-Object -Last 1
if ($lastExecution) {
    Write-Host $lastExecution.Line
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 2. isFirstMessage e messageCount
Write-Host "🔢 DADOS DE PRIMEIRA MENSAGEM:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
if ($lastExecution) {
    if ($lastExecution.Line -match 'isFirstMessage["\s]*:\s*([^,}]+)') {
        Write-Host "isFirstMessage: $($matches[1])" -ForegroundColor Cyan
    }
    if ($lastExecution.Line -match 'messageCount["\s]*:\s*([^,}]+)') {
        Write-Host "messageCount: $($matches[1])" -ForegroundColor Cyan
    }
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 3. Decisão de fluxo
Write-Host "🎯 DECISÃO DE FLUXO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$flowDecision = Select-String -Path $LogFile -Pattern "Using welcome flow|No welcome flow configured|Found flow.*via GetActiveFlowService" | Select-Object -Last 3
if ($flowDecision) {
    $flowDecision | ForEach-Object { Write-Host $_.Line }
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 4. Resultado da execução
Write-Host "✅ RESULTADO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$result = Select-String -Path $LogFile -Pattern "FlowBuilder executado com sucesso|No active flow found" | Select-Object -Last 1
if ($result) {
    Write-Host $result.Line -ForegroundColor Green
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 5. shouldExecuteFlow
Write-Host "🚦 ELEGIBILIDADE DO TICKET:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$eligibility = Select-String -Path $LogFile -Pattern "\[shouldExecuteFlow\]" | Select-Object -Last 1
if ($eligibility) {
    Write-Host $eligibility.Line
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 6. Bloqueios (se houver)
Write-Host "🚫 BLOQUEIOS (se houver):" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$blocks = Select-String -Path $LogFile -Pattern "\[FLOW_GATE\]" | Select-Object -Last 3
if ($blocks) {
    $blocks | ForEach-Object { Write-Host $_.Line -ForegroundColor Red }
} else {
    Write-Host "Nenhum bloqueio encontrado ✅" -ForegroundColor Green
}
Write-Host ""

# 7. Cache (se aplicável)
Write-Host "💾 CACHE:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$cache = Select-String -Path $LogFile -Pattern "Cache hit|Cached.*active flows" | Select-Object -Last 2
if ($cache) {
    $cache | ForEach-Object { Write-Host $_.Line -ForegroundColor Cyan }
} else {
    Write-Host "Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Análise concluída" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan

