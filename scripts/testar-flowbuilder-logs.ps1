# Script para testar e analisar logs do FlowBuilder via API

param(
    [string]$ApiBaseUrl = "http://localhost:8080",
    [string]$AuthToken = "",
    [int]$Count = 30
)

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "🔍 TESTE AUTOMÁTICO - FLOWBUILDER LOGS" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

if (-not $AuthToken) {
    Write-Host "❌ Token de autenticação não fornecido!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Como usar:" -ForegroundColor Yellow
    Write-Host "   .\scripts\testar-flowbuilder-logs.ps1 -AuthToken 'seu-token-aqui'" -ForegroundColor White
    Write-Host ""
    Write-Host "💡 Ou com URL customizada:" -ForegroundColor Yellow
    Write-Host "   .\scripts\testar-flowbuilder-logs.ps1 -ApiBaseUrl 'http://localhost:3000' -AuthToken 'seu-token'" -ForegroundColor White
    exit 1
}

$url = "$ApiBaseUrl/flowbuilder/debug/logs?count=$Count"

Write-Host "📡 Conectando em: $url" -ForegroundColor Cyan
Write-Host ""

try {
    $headers = @{
        "Authorization" = "Bearer $AuthToken"
        "Content-Type" = "application/json"
    }

    $response = Invoke-RestMethod -Uri $url -Method Get -Headers $headers -ErrorAction Stop

    if ($response.success) {
        Write-Host "✅ Logs recuperados com sucesso!" -ForegroundColor Green
        Write-Host "   Total de logs: $($response.count)" -ForegroundColor Cyan
        Write-Host ""

        if ($response.count -eq 0) {
            Write-Host "⚠️  Nenhum log encontrado. Envie uma mensagem primeiro!" -ForegroundColor Yellow
            exit 0
        }

        # Analisar logs
        Write-Host "==========================================" -ForegroundColor Cyan
        Write-Host "📋 ANÁLISE DOS LOGS" -ForegroundColor Cyan
        Write-Host "==========================================" -ForegroundColor Cyan
        Write-Host ""

        # 1. Última tentativa de execução
        Write-Host "📋 ÚLTIMA TENTATIVA DE EXECUÇÃO:" -ForegroundColor Green
        Write-Host "--------------------------------" -ForegroundColor Gray
        $lastExecution = $response.logs | Where-Object { $_.message -like "*Tentando executar*" -or $_.message -like "*handleFlowExecution*" } | Select-Object -First 1
        if ($lastExecution) {
            Write-Host "  Mensagem: $($lastExecution.message)" -ForegroundColor White
            if ($lastExecution.data) {
                Write-Host "  Dados:" -ForegroundColor Gray
                $lastExecution.data.PSObject.Properties | ForEach-Object {
                    Write-Host "    $($_.Name): $($_.Value)" -ForegroundColor Cyan
                }
            }
        } else {
            Write-Host "  ❌ Não encontrado" -ForegroundColor Yellow
        }
        Write-Host ""

        # 2. isFirstMessage e messageCount
        Write-Host "🔢 DADOS DE PRIMEIRA MENSAGEM:" -ForegroundColor Green
        Write-Host "--------------------------------" -ForegroundColor Gray
        $firstMsgLog = $response.logs | Where-Object { $_.data.isFirstMessage -ne $null -or $_.data.messageCount -ne $null } | Select-Object -First 1
        if ($firstMsgLog -and $firstMsgLog.data) {
            if ($firstMsgLog.data.isFirstMessage -ne $null) {
                $color = if ($firstMsgLog.data.isFirstMessage) { "Green" } else { "Yellow" }
                Write-Host "  ✅ isFirstMessage: $($firstMsgLog.data.isFirstMessage)" -ForegroundColor $color
            }
            if ($firstMsgLog.data.messageCount -ne $null) {
                Write-Host "  ✅ messageCount: $($firstMsgLog.data.messageCount)" -ForegroundColor Cyan
            }
        } else {
            Write-Host "  ❌ Não encontrado" -ForegroundColor Yellow
        }
        Write-Host ""

        # 3. Decisão de fluxo
        Write-Host "🎯 DECISÃO DE FLUXO:" -ForegroundColor Green
        Write-Host "--------------------------------" -ForegroundColor Gray
        $flowDecision = $response.logs | Where-Object { 
            $_.message -like "*welcome flow*" -or 
            $_.message -like "*Found flow*" -or 
            $_.message -like "*flowIdWelcome*" 
        } | Select-Object -First 3
        if ($flowDecision) {
            $flowDecision | ForEach-Object {
                Write-Host "  $($_.message)" -ForegroundColor White
            }
        } else {
            Write-Host "  ❌ Não encontrado" -ForegroundColor Yellow
        }
        Write-Host ""

        # 4. Resultado da execução
        Write-Host "✅ RESULTADO:" -ForegroundColor Green
        Write-Host "--------------------------------" -ForegroundColor Gray
        $result = $response.logs | Where-Object { 
            $_.message -like "*executado com sucesso*" -or 
            $_.message -like "*No active flow*" -or
            $_.message -like "*Resumed paused flow*"
        } | Select-Object -First 1
        if ($result) {
            Write-Host "  $($result.message)" -ForegroundColor Green
        } else {
            Write-Host "  ❌ Não encontrado" -ForegroundColor Yellow
        }
        Write-Host ""

        # 5. Todos os logs (últimos)
        Write-Host "📜 TODOS OS LOGS (últimos $Count):" -ForegroundColor Green
        Write-Host "--------------------------------" -ForegroundColor Gray
        $response.logs | ForEach-Object {
            $time = [DateTime]::Parse($_.timestamp).ToString("HH:mm:ss")
            Write-Host "  [$time] [$($_.level)] $($_.message)" -ForegroundColor White
            if ($_.data -and $_.data.PSObject.Properties.Count -gt 0) {
                $_.data.PSObject.Properties | ForEach-Object {
                    Write-Host "      $($_.Name): $($_.Value)" -ForegroundColor Gray
                }
            }
        }
        Write-Host ""

    } else {
        Write-Host "❌ Erro na resposta da API" -ForegroundColor Red
        Write-Host $response | ConvertTo-Json
    }

} catch {
    Write-Host "❌ Erro ao conectar com a API:" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Verifique:" -ForegroundColor Yellow
    Write-Host "   1. O backend está rodando?" -ForegroundColor White
    Write-Host "   2. A URL está correta? ($ApiBaseUrl)" -ForegroundColor White
    Write-Host "   3. O token de autenticação está válido?" -ForegroundColor White
    exit 1
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Análise concluída" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan

