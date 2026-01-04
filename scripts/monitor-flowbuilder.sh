#!/bin/bash

# Script de Monitoramento FlowBuilder
# Uso: ./monitor-flowbuilder.sh [log_file]

LOG_FILE=${1:-"logs/app.log"}

echo "=========================================="
echo "📊 MONITORAMENTO FLOWBUILDER"
echo "=========================================="
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Execuções bem-sucedidas
echo -e "${GREEN}✅ Execuções Bem-Sucedidas:${NC}"
SUCCESS_COUNT=$(grep -c "FlowBuilder executado com sucesso" "$LOG_FILE" 2>/dev/null || echo "0")
echo "   Total: $SUCCESS_COUNT"
echo ""

# 2. Tentativas de execução
echo -e "${GREEN}🔄 Tentativas de Execução:${NC}"
ATTEMPT_COUNT=$(grep -c "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null || echo "0")
echo "   Total: $ATTEMPT_COUNT"
echo ""

# 3. Taxa de sucesso
if [ "$ATTEMPT_COUNT" -gt 0 ]; then
    SUCCESS_RATE=$(echo "scale=2; $SUCCESS_COUNT * 100 / $ATTEMPT_COUNT" | bc)
    echo -e "${GREEN}📈 Taxa de Sucesso:${NC}"
    echo "   $SUCCESS_RATE%"
    echo ""
fi

# 4. Bloqueios por motivo
echo -e "${YELLOW}🚫 Bloqueios por Motivo:${NC}"
grep "\[FLOW_GATE\]" "$LOG_FILE" 2>/dev/null | grep -o "reason: [^,}]*" | sort | uniq -c | sort -rn | head -10
echo ""

# 5. Erros
echo -e "${RED}❌ Erros Encontrados:${NC}"
ERROR_COUNT=$(grep -c "Error in handleFlowExecution" "$LOG_FILE" 2>/dev/null || echo "0")
echo "   Total de erros: $ERROR_COUNT"
if [ "$ERROR_COUNT" -gt 0 ]; then
    echo "   Últimos 5 erros:"
    grep "Error in handleFlowExecution" "$LOG_FILE" 2>/dev/null | tail -5 | sed 's/^/   /'
fi
echo ""

# 6. Top 10 tickets com mais tentativas
echo -e "${GREEN}🔝 Top 10 Tickets (mais tentativas):${NC}"
grep "\[FLOWBUILDER\] Tentando executar" "$LOG_FILE" 2>/dev/null | grep -o "ticketId: [0-9]*" | sort | uniq -c | sort -rn | head -10 | sed 's/^/   /'
echo ""

# 7. Últimas 10 execuções
echo -e "${GREEN}📝 Últimas 10 Execuções:${NC}"
grep "\[FLOWBUILDER\]" "$LOG_FILE" 2>/dev/null | tail -10 | sed 's/^/   /'
echo ""

# 8. Resumo de decisões shouldExecuteFlow
echo -e "${GREEN}🎯 Decisões shouldExecuteFlow:${NC}"
ALLOWED=$(grep -c "decision: \"allowed\"" "$LOG_FILE" 2>/dev/null || echo "0")
BLOCKED=$(grep -c "decision: \"blocked\"" "$LOG_FILE" 2>/dev/null || echo "0")
echo "   Permitidos: $ALLOWED"
echo "   Bloqueados: $BLOCKED"
echo ""

echo "=========================================="
echo "✅ Monitoramento concluído"
echo "=========================================="

