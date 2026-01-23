# ✅ Implementação: Atualização em Produção - Correções RabbitMQ

## 📋 Resumo

Implementação completa da **Opção A** para habilitar DLX (Dead Letter Exchange) no RabbitMQ durante atualizações em produção.

**Data de Implementação:** 22 de Janeiro de 2025  
**Status:** ✅ **IMPLEMENTADO**

---

## 🔧 Mudanças Implementadas

### **1. Adicionado `RABBITMQ_ENABLE_DLX` no `.env`**

**Arquivo:** `install.sh` - Função `save_env_file()` (linha ~1202)

**Mudança:**
```bash
# --- RabbitMQ ---
RABBITMQ_HOST=whaticket-rabbitmq
RABBITMQ_PORT=5672
RABBIT_USER=${RABBIT_USER}
RABBIT_PASS=${RABBIT_PASS}
RABBITMQ_URI=amqp://\${RABBIT_USER}:\${RABBIT_PASS}@whaticket-rabbitmq:5672/
RABBITMQ_ENABLE_DLX=${RABBITMQ_ENABLE_DLX:-false}  # ✅ NOVO
```

**Comportamento:**
- Nova instalação: `false` (padrão)
- Atualização: preserva valor existente ou usa `false` se não existir

---

### **2. Carregamento de `RABBITMQ_ENABLE_DLX` do `.env` existente**

**Arquivo:** `install.sh` - Função `load_env_file()` (linha ~1117)

**Mudança:**
```bash
RABBIT_USER_CURRENT="$RABBIT_USER"
RABBIT_PASS_CURRENT="$RABBIT_PASS"
RABBITMQ_ENABLE_DLX_CURRENT="${RABBITMQ_ENABLE_DLX:-false}"  # ✅ NOVO
REDIS_PASSWORD_CURRENT="$REDIS_PASSWORD"
```

**Comportamento:**
- Carrega valor existente do `.env` durante atualizações
- Usa `false` como padrão se não existir

---

### **3. Atualizado `docker-compose.yml` para usar variável**

**Arquivo:** `docker-compose.yml` (linha 228)

**Mudança:**
```yaml
# Antes:
- RABBITMQ_ENABLE_DLX=false

# Depois:
- RABBITMQ_ENABLE_DLX=${RABBITMQ_ENABLE_DLX:-false}  # ✅ Usa variável do .env
```

**Comportamento:**
- Lê valor do `.env` em vez de usar valor hardcoded
- Usa `false` como padrão se variável não existir

---

### **4. Pergunta interativa sobre DLX durante atualização**

**Arquivo:** `install.sh` - Função `collect_data_update_simplified()` (linha ~2505)

**Mudança:**
```bash
# Pergunta sobre Dead Letter Exchange (DLX)
echo ""
echo_info "Configuração do RabbitMQ Dead Letter Exchange (DLX):"
echo_info "O DLX ajuda a evitar perda de mensagens, mas requer deletar filas existentes."
echo_warning "⚠️  ATENÇÃO: Habilitar DLX vai deletar todas as filas do RabbitMQ!"
echo_warning "    Mensagens pendentes nas filas serão perdidas."
read -r -p "Deseja habilitar DLX? (s/N): " enable_dlx_choice
if [[ "$enable_dlx_choice" == "s" || "$enable_dlx_choice" == "S" ]]; then
  RABBITMQ_ENABLE_DLX="true"
  echo_warning "⚠️  DLX será habilitado. As filas do RabbitMQ serão deletadas e recriadas."
else
  RABBITMQ_ENABLE_DLX="${RABBITMQ_ENABLE_DLX_CURRENT:-false}"
  echo_info "DLX permanecerá desabilitado."
fi
```

**Comportamento:**
- Aparece apenas quando usuário escolhe alterar outras configurações
- Se não alterar, preserva valor existente
- Avisa claramente sobre perda de mensagens pendentes

---

### **5. Função para deletar filas do RabbitMQ**

**Arquivo:** `install.sh` - Nova função `delete_rabbitmq_queues()` (linha ~1622)

**Funcionalidades:**
- Verifica se DLX será habilitado
- Para o backend antes de deletar (evita conflitos)
- Deleta todas as filas principais:
  - `onticket.incoming`
  - `onticket.outgoing`
  - `onticket.ack`
  - `onticket.campaign`
  - `onticket.campaign.start`
  - `onticket.schedule`
  - `onticket.maintenance`
- Trata erros (filas que não existem)
- Mostra resumo do que foi deletado

**Código:**
```bash
delete_rabbitmq_queues() {
  if [ "${RABBITMQ_ENABLE_DLX:-false}" != "true" ]; then
    return 0  # Não precisa deletar se DLX não será habilitado
  fi
  
  # Para o backend
  docker compose stop backend
  
  # Deleta filas
  for queue in "${queues[@]}"; do
    docker exec whaticket-rabbitmq rabbitmqctl delete_queue "$queue"
  done
  
  # Mostra resumo
  echo_success "Filas deletadas. Serão recriadas com DLX na próxima inicialização."
}
```

---

### **6. Integração no fluxo de atualização**

**Arquivo:** `install.sh` - Função `run_update_ghcr_installation()` (linha ~2750)

**Mudança:**
```bash
# Deletar filas do RabbitMQ se DLX será habilitado
delete_rabbitmq_queues

docker_compose_pull
docker_compose_up "$needs_force_recreate"
```

**Ordem de execução:**
1. Coleta dados (incluindo pergunta sobre DLX)
2. Salva `.env` com `RABBITMQ_ENABLE_DLX`
3. Atualiza `docker-compose.yml`
4. **Deleta filas** (se DLX habilitado) ← **NOVO**
5. Faz pull das imagens
6. Recria containers
7. Backend cria filas com DLX (se habilitado)

---

### **7. Valor padrão em novas instalações**

**Arquivo:** `install.sh` - Função `collect_all_data_new_install()` (linha ~2272)

**Mudança:**
```bash
set_rabbitmq_credentials
set_redis_credentials
# Definir RABBITMQ_ENABLE_DLX como false por padrão em novas instalações
RABBITMQ_ENABLE_DLX="${RABBITMQ_ENABLE_DLX:-false}"  # ✅ NOVO
generate_internal_secrets
```

**Comportamento:**
- Novas instalações sempre começam com `RABBITMQ_ENABLE_DLX=false`
- Usuário pode editar `.env` manualmente depois se quiser

---

## 📊 Fluxo de Atualização Completo

### **Cenário 1: Atualização Sem Habilitar DLX**

1. Usuário executa instalador (opção 2)
2. Instalador carrega `.env` existente
3. Pergunta: "Deseja alterar outras configurações?"
4. Usuário responde "N"
5. Preserva `RABBITMQ_ENABLE_DLX=false` (ou adiciona se não existir)
6. Atualiza `docker-compose.yml`
7. **NÃO deleta filas** (DLX não habilitado)
8. Recria containers
9. ✅ **Funciona como antes, sem mudanças**

### **Cenário 2: Atualização Habilitando DLX**

1. Usuário executa instalador (opção 2)
2. Instalador carrega `.env` existente
3. Pergunta: "Deseja alterar outras configurações?"
4. Usuário responde "s"
5. Pergunta: "Deseja habilitar DLX?"
6. Usuário responde "s"
7. Define `RABBITMQ_ENABLE_DLX=true` no `.env`
8. Atualiza `docker-compose.yml`
9. **Para o backend**
10. **Deleta todas as filas do RabbitMQ**
11. Faz pull das imagens
12. Recria containers
13. Backend inicia e cria filas **com DLX**
14. ✅ **DLX habilitado, filas recriadas**

### **Cenário 3: Nova Instalação**

1. Usuário executa instalador (opção 1)
2. Coleta todos os dados
3. Define `RABBITMQ_ENABLE_DLX=false` (padrão)
4. Salva `.env`
5. Cria containers
6. Backend cria filas **sem DLX**
7. ✅ **Funciona como antes**

---

## ✅ Checklist de Implementação

- [x] Adicionar `RABBITMQ_ENABLE_DLX` na função `save_env_file()`
- [x] Adicionar `RABBITMQ_ENABLE_DLX_CURRENT` na função `load_env_file()`
- [x] Atualizar `docker-compose.yml` linha 228 para usar `${RABBITMQ_ENABLE_DLX:-false}`
- [x] Adicionar pergunta sobre DLX em `collect_data_update_simplified()`
- [x] Criar função `delete_rabbitmq_queues()`
- [x] Integrar chamada de `delete_rabbitmq_queues()` no fluxo de atualização
- [x] Adicionar valor padrão em novas instalações
- [x] Preservar valor existente quando não alterar configurações

---

## 🔍 Pontos de Atenção

### **1. Perda de Mensagens Pendentes**

⚠️ **CRÍTICO:** Ao habilitar DLX, as filas são deletadas e mensagens pendentes são perdidas.

**Solução implementada:**
- Avisos claros na interface
- Backend é parado antes de deletar (evita novas mensagens)
- Usuário confirma explicitamente

### **2. Ordem de Operações**

✅ **Correto:**
1. Parar backend
2. Deletar filas
3. Atualizar `.env` e `docker-compose.yml`
4. Recriar containers
5. Backend cria filas com DLX

### **3. Compatibilidade com Instalações Antigas**

✅ **Seguro:**
- Instalações antigas sem `RABBITMQ_ENABLE_DLX` no `.env` usam `false` (padrão)
- Comportamento atual é mantido
- Não quebra instalações existentes

---

## 🧪 Testes Recomendados

### **Teste 1: Nova Instalação**
- [ ] Executar instalador (opção 1)
- [ ] Verificar que `.env` tem `RABBITMQ_ENABLE_DLX=false`
- [ ] Verificar que filas são criadas sem DLX
- [ ] Verificar que sistema funciona normalmente

### **Teste 2: Atualização Sem DLX**
- [ ] Executar instalador (opção 2)
- [ ] Responder "N" para alterar configurações
- [ ] Verificar que filas não são deletadas
- [ ] Verificar que sistema funciona normalmente

### **Teste 3: Atualização Com DLX**
- [ ] Executar instalador (opção 2)
- [ ] Responder "s" para alterar configurações
- [ ] Responder "s" para habilitar DLX
- [ ] Verificar que backend é parado
- [ ] Verificar que filas são deletadas
- [ ] Verificar que filas são recriadas com DLX
- [ ] Verificar que sistema funciona normalmente

---

## 📚 Arquivos Modificados

1. ✅ `install.sh`
   - Função `load_env_file()` - linha ~1117
   - Função `save_env_file()` - linha ~1202
   - Função `collect_data_update_simplified()` - linha ~2505
   - Função `collect_all_data_new_install()` - linha ~2272
   - Nova função `delete_rabbitmq_queues()` - linha ~1622
   - Função `run_update_ghcr_installation()` - linha ~2750

2. ✅ `docker-compose.yml`
   - Linha 228: usa variável `${RABBITMQ_ENABLE_DLX:-false}`

---

## 🎯 Próximos Passos

1. ✅ **Concluído:** Implementação completa
2. ⚠️ **Pendente:** Testes em ambiente de desenvolvimento
3. ⚠️ **Pendente:** Documentação no README do instalador
4. ⚠️ **Pendente:** Deploy em produção

---

## 📚 Referências

- **Análise Original:** `ANALISE_ATUALIZACAO_PRODUCAO_RABBITMQ.md`
- **Análise de Perda de Mensagens:** `ANALISE_PERDA_MENSAGENS_RABBITMQ.md`
- **Correções Implementadas:** `CORRECOES_PERDA_MENSAGENS_IMPLEMENTADAS.md`
- **Como Deletar Filas:** `COMO_DELETAR_FILAS_RABBITMQ.md`

---

**Data de Implementação:** 22 de Janeiro de 2025  
**Status:** ✅ **IMPLEMENTADO - Aguardando Testes**  
**Implementado por:** AI Assistant

