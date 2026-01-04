# Script para analisar logs do FlowBuilder
# Pode ser usado de duas formas:
# 1. Se você tem arquivo de log: .\analisar-logs-flowbuilder.ps1 -LogFile "caminho\para\log.txt"
# 2. Se você colar os logs aqui: .\analisar-logs-flowbuilder.ps1 -LogContent "cole os logs aqui"

param(
    [string]$LogFile = "",
    [string]$LogContent = ""
)

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "🔍 ANÁLISE DE LOGS - FLOWBUILDER" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$logs = ""

if ($LogContent) {
    $logs = $LogContent
    Write-Host "✅ Analisando logs fornecidos diretamente" -ForegroundColor Green
} elseif ($LogFile -and (Test-Path $LogFile)) {
    $logs = Get-Content $LogFile -Raw
    Write-Host "✅ Analisando arquivo: $LogFile" -ForegroundColor Green
} else {
    Write-Host "❌ Nenhum log fornecido" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Como usar:" -ForegroundColor Yellow
    Write-Host "   1. Cole os logs do console aqui:" -ForegroundColor White
    Write-Host "      `$logs = @'" -ForegroundColor Gray
    Write-Host "      [cole seus logs aqui]" -ForegroundColor Gray
    Write-Host "      '@" -ForegroundColor Gray
    Write-Host "      .\analisar-logs-flowbuilder.ps1 -LogContent `$logs" -ForegroundColor Gray
    Write-Host ""
    Write-Host "   2. Ou forneça um arquivo de log:" -ForegroundColor White
    Write-Host "      .\analisar-logs-flowbuilder.ps1 -LogFile 'caminho\para\log.txt'" -ForegroundColor Gray
    exit 1
}

Write-Host ""

# 1. Última tentativa de execução
Write-Host "📋 ÚLTIMA TENTATIVA DE EXECUÇÃO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$lastExecution = $logs | Select-String -Pattern "\[FLOWBUILDER\].*Tentando executar|\[handleFlowExecution\].*Iniciando" | Select-Object -Last 1
if ($lastExecution) {
    Write-Host $lastExecution.Line -ForegroundColor White
} else {
    Write-Host "❌ Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 2. isFirstMessage e messageCount
Write-Host "🔢 DADOS DE PRIMEIRA MENSAGEM:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$firstMsgLog = $logs | Select-String -Pattern "isFirstMessage|messageCount" | Select-Object -Last 3
if ($firstMsgLog) {
    $firstMsgLog | ForEach-Object {
        $line = $_.Line
        if ($line -match 'isFirstMessage["\s]*:\s*([^,}\s]+)') {
            Write-Host "  ✅ isFirstMessage: $($matches[1])" -ForegroundColor Cyan
        }
        if ($line -match 'messageCount["\s]*:\s*([^,}\s]+)') {
            Write-Host "  ✅ messageCount: $($matches[1])" -ForegroundColor Cyan
        }
    }
} else {
    Write-Host "❌ Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 3. Decisão de fluxo
Write-Host "🎯 DECISÃO DE FLUXO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$flowDecision = $logs | Select-String -Pattern "Using welcome flow|No welcome flow configured|Found flow.*via GetActiveFlowService|flowIdWelcome" | Select-Object -Last 3
if ($flowDecision) {
    $flowDecision | ForEach-Object { Write-Host "  $($_.Line)" -ForegroundColor White }
} else {
    Write-Host "❌ Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 4. Resultado da execução
Write-Host "✅ RESULTADO:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$result = $logs | Select-String -Pattern "FlowBuilder executado com sucesso|No active flow found|Resumed paused flow" | Select-Object -Last 1
if ($result) {
    Write-Host "  $($result.Line)" -ForegroundColor Green
} else {
    Write-Host "❌ Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 5. shouldExecuteFlow
Write-Host "🚦 ELEGIBILIDADE DO TICKET:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$eligibility = $logs | Select-String -Pattern "\[shouldExecuteFlow\]" | Select-Object -Last 1
if ($eligibility) {
    Write-Host "  $($eligibility.Line)" -ForegroundColor White
} else {
    Write-Host "❌ Não encontrado" -ForegroundColor Yellow
}
Write-Host ""

# 6. Bloqueios (se houver)
Write-Host "🚫 BLOQUEIOS (se houver):" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$blocks = $logs | Select-String -Pattern "\[FLOW_GATE\]" | Select-Object -Last 3
if ($blocks) {
    $blocks | ForEach-Object { Write-Host "  ⚠️  $($_.Line)" -ForegroundColor Red }
} else {
    Write-Host "  ✅ Nenhum bloqueio encontrado" -ForegroundColor Green
}
Write-Host ""

# 7. Cache (se aplicável)
Write-Host "💾 CACHE:" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$cache = $logs | Select-String -Pattern "Cache hit|Cached.*active flows|Cache miss" | Select-Object -Last 2
if ($cache) {
    $cache | ForEach-Object { Write-Host "  $($_.Line)" -ForegroundColor Cyan }
} else {
    Write-Host "  ℹ️  Não encontrado (pode ser primeira chamada)" -ForegroundColor Yellow
}
Write-Host ""

# 8. Erros (se houver)
Write-Host "❌ ERROS (se houver):" -ForegroundColor Green
Write-Host "--------------------------------" -ForegroundColor Gray
$errors = $logs | Select-String -Pattern "\[FLOWBUILDER\].*[Ee]rror|\[FLOWBUILDER\].*[Ff]ailed" | Select-Object -Last 3
if ($errors) {
    $errors | ForEach-Object { Write-Host "  ❌ $($_.Line)" -ForegroundColor Red }
} else {
    Write-Host "  ✅ Nenhum erro encontrado" -ForegroundColor Green
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Análise concluída" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan

