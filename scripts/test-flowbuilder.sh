#!/bin/bash

# Script para testar FlowBuilder - captura logs relevantes

echo "=========================================="
echo "🔍 ANÁLISE DE LOGS - FLOWBUILDER"
echo "=========================================="
echo ""

LOG_FILE=${1:-"logs/app.log"}

# 1. Última tentativa de execução
echo "📋 ÚLTIMA TENTATIVA DE EXECUÇÃO:"
echo "--------------------------------"
grep "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null | tail -1 | jq -r '.' 2>/dev/null || grep "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null | tail -1
echo ""

# 2. isFirstMessage e messageCount
echo "🔢 DADOS DE PRIMEIRA MENSAGEM:"
echo "--------------------------------"
grep "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null | tail -1 | grep -o '"isFirstMessage":[^,]*' || echo "Não encontrado"
grep "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null | tail -1 | grep -o '"messageCount":[^,]*' || echo "Não encontrado"
echo ""

# 3. Decisão de fluxo
echo "🎯 DECISÃO DE FLUXO:"
echo "--------------------------------"
grep "Using welcome flow\|No welcome flow configured\|Found flow.*via GetActiveFlowService" "$LOG_FILE" 2>/dev/null | tail -3
echo ""

# 4. Resultado da execução
echo "✅ RESULTADO:"
echo "--------------------------------"
grep "FlowBuilder executado com sucesso\|No active flow found" "$LOG_FILE" 2>/dev/null | tail -1
echo ""

# 5. shouldExecuteFlow
echo "🚦 ELEGIBILIDADE DO TICKET:"
echo "--------------------------------"
grep "\[shouldExecuteFlow\]" "$LOG_FILE" 2>/dev/null | tail -1 | jq -r '.' 2>/dev/null || grep "\[shouldExecuteFlow\]" "$LOG_FILE" 2>/dev/null | tail -1
echo ""

# 6. Bloqueios (se houver)
echo "🚫 BLOQUEIOS (se houver):"
echo "--------------------------------"
grep "\[FLOW_GATE\]" "$LOG_FILE" 2>/dev/null | tail -3 || echo "Nenhum bloqueio encontrado"
echo ""

echo "=========================================="
echo "✅ Análise concluída"
echo "=========================================="

