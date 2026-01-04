# 🚀 PLANO DE DEPLOY - CORREÇÕES FLOWBUILDER

## ✅ Status Atual
- ✅ Testado em desenvolvimento
- ✅ Funcionando corretamente
- ✅ Logs implementados
- ✅ Correções críticas aplicadas

---

## 📋 CHECKLIST PRÉ-DEPLOY

### 1. Validações Finais
- [ ] Verificar que não há erros de compilação
- [ ] Confirmar que todos os logs estão funcionando
- [ ] Testar cenário de primeira mensagem (contato novo)
- [ ] Testar cenário de mensagem subsequente
- [ ] Testar com fluxo de boas-vindas configurado
- [ ] Testar com fluxo de boas-vindas NÃO configurado
- [ ] Testar com integrações (Dialogflow/Typebot) configuradas
- [ ] Verificar que FlowBuilder tem prioridade sobre integrações

### 2. Backup e Segurança
- [ ] Fazer backup do banco de dados
- [ ] Fazer backup do código atual (tag git)
- [ ] Documentar versão atual do sistema
- [ ] Verificar espaço em disco para logs

### 3. Preparação do Ambiente
- [ ] Verificar variáveis de ambiente
- [ ] Confirmar que logger está configurado corretamente
- [ ] Verificar permissões de escrita para logs
- [ ] Testar conexão com banco de dados

---

## 🚀 PROCESSO DE DEPLOY

### Passo 1: Deploy Gradual (Recomendado)

#### Opção A: Deploy em Horário de Baixo Tráfego
1. **Horário sugerido:** Madrugada (2h-5h) ou domingo
2. **Duração estimada:** 15-30 minutos
3. **Rollback:** Preparar script de rollback rápido

#### Opção B: Feature Flag (Se disponível)
1. Ativar correções apenas para 10% dos tickets
2. Monitorar por 24h
3. Aumentar gradualmente para 50%, depois 100%

### Passo 2: Monitoramento Imediato (Primeiras 2 horas)

#### Logs a Monitorar
```bash
# Buscar logs de FlowBuilder
grep "[FLOWBUILDER]" logs/app.log | tail -100

# Buscar bloqueios
grep "[FLOW_GATE]" logs/app.log | tail -50

# Buscar erros
grep "Error in handleFlowExecution" logs/app.log | tail -50

# Taxa de sucesso
grep "FlowBuilder executado com sucesso" logs/app.log | wc -l
```

#### Métricas a Acompanhar
- ✅ Taxa de ativação de fluxos (deve aumentar)
- ✅ Número de bloqueios por motivo
- ✅ Erros relacionados a FlowBuilder
- ✅ Tempo de resposta do sistema

### Passo 3: Validação Funcional (Primeiras 24h)

#### Testes em Produção
1. **Teste Manual:**
   - Criar contato novo via WhatsApp
   - Verificar se fluxo de boas-vindas executa
   - Enviar mensagem subsequente
   - Verificar se fluxo continua corretamente

2. **Monitoramento Automatizado:**
   - Dashboard de métricas (se disponível)
   - Alertas para erros críticos
   - Monitoramento de performance

---

## 📊 MÉTRICAS DE SUCESSO

### Indicadores Positivos ✅
- Taxa de ativação de fluxos **aumentou** em relação ao período anterior
- Logs mostram `[FLOWBUILDER] FlowBuilder executado com sucesso` frequentemente
- Redução de tickets sem resposta automática
- Sem aumento significativo de erros

### Indicadores de Problema ⚠️
- Taxa de ativação **diminuiu** ou permanece igual
- Muitos logs `[FLOW_GATE]` com mesmo motivo
- Erros recorrentes em `handleFlowExecution`
- Aumento de tempo de resposta

---

## 🔄 PLANO DE ROLLBACK

### Se algo der errado:

1. **Rollback Rápido (5 minutos)**
   ```bash
   # Reverter para commit anterior
   git revert HEAD
   # Ou restaurar backup do código
   ```

2. **Rollback de Banco (se necessário)**
   ```bash
   # Restaurar backup do banco
   # Apenas se houver mudanças estruturais
   ```

3. **Comunicação**
   - Notificar equipe
   - Documentar problema encontrado
   - Analisar logs para entender causa

---

## 📝 PÓS-DEPLOY (48h após)

### Análise de Logs

#### Comandos Úteis
```bash
# Contar execuções bem-sucedidas
grep "FlowBuilder executado com sucesso" logs/app.log | wc -l

# Contar bloqueios por motivo
grep "\[FLOW_GATE\]" logs/app.log | grep -o "reason: [^,]*" | sort | uniq -c

# Top 10 tickets com mais tentativas
grep "\[FLOWBUILDER\] Tentando executar" logs/app.log | grep -o "ticketId: [0-9]*" | sort | uniq -c | sort -rn | head -10

# Erros mais comuns
grep "Error in handleFlowExecution" logs/app.log | grep -o "error: [^,]*" | sort | uniq -c | sort -rn
```

### Relatório de Análise
1. **Taxa de Sucesso:**
   - Total de tentativas
   - Total de execuções bem-sucedidas
   - Taxa percentual

2. **Principais Bloqueios:**
   - Listar top 5 motivos de bloqueio
   - Quantidade de cada um
   - Ações corretivas necessárias

3. **Performance:**
   - Tempo médio de execução
   - Impacto no tempo de resposta geral
   - Uso de recursos

---

## 🎯 PRÓXIMOS PASSOS APÓS DEPLOY

### Curto Prazo (1 semana)
1. Monitorar logs diariamente
2. Coletar feedback de usuários
3. Ajustar conforme necessário

### Médio Prazo (1 mês)
1. Implementar Fase 3 (Robustez):
   - Mutex para resumeFlowExecution
   - Cleanup job para FlowExecution antigas
   - MessageBufferScheduler persistente

2. Implementar Fase 4 (Desempenho):
   - Configurar níveis de log por ambiente
   - Converter imports dinâmicos
   - Cache para GetActiveFlowService

### Longo Prazo (3 meses)
1. Refatorar ExecuteFlowBuilderService.ts
2. Implementar testes automatizados
3. Criar dashboard de métricas

---

## 📞 CONTATOS E SUPORTE

### Em caso de problemas:
1. Verificar logs primeiro
2. Consultar este documento
3. Revisar código das correções
4. Contatar equipe de desenvolvimento

---

## ✅ CHECKLIST PÓS-DEPLOY (48h)

- [ ] Logs sendo gerados corretamente
- [ ] Taxa de ativação aumentou
- [ ] Sem erros críticos
- [ ] Performance estável
- [ ] Feedback positivo dos usuários
- [ ] Relatório de análise completo
- [ ] Decisão sobre próximas melhorias

---

**Data de Criação:** $(date)
**Versão:** 1.0
**Status:** Pronto para Deploy

