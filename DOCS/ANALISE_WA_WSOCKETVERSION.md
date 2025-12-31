# 📋 Análise: Alterar WA_WSOCKETVERSION no Menu de Diagnóstico

## 🎯 Objetivo

Adicionar uma opção no menu de diagnóstico/manutenção do instalador para alterar a variável `WA_WSOCKETVERSION` no arquivo `.env` e reiniciar o container backend.

## 🔍 Contexto Atual

### 1. **Estrutura do Menu de Manutenção**

- **Localização:** `show_maintenance_menu()` (linha ~3705)
- **Processamento:** `run_maintenance_menu()` (linha ~3755) com switch/case
- **Seção:** `🔧 MANUTENÇÃO` (linha ~3739)
- **Última opção atual:** `[26]` Validar Healthchecks

### 2. **Variável WA_WSOCKETVERSION**

- **Formato:** Array JSON com 3 números
- **Exemplo:** `WA_WSOCKETVERSION=[2,3000,1030831524]`
- **Uso no Backend:** `backend/src/libs/wbot.ts` (linha 369-391)
- **Validação no Backend:**
  ```typescript
  const parsed = JSON.parse(process.env.WA_WSOCKETVERSION) as number[];
  if (Array.isArray(parsed) && parsed.length >= 3) {
    // Usa a versão
  }
  ```
- **Propósito:** Forçar uma versão específica do WhatsApp Web Socket ao invés de buscar a mais recente

### 3. **Localização no .env**

- **Arquivo:** `$APP_DIR/.env`
- **Formato no arquivo:** `WA_WSOCKETVERSION=[2,3000,1030831524]`
- **Não tem chaves de aspas** - é um array JSON direto

## 📐 Estrutura da Implementação

### Função Principal: `update_wa_wsocketversion()`

```bash
update_wa_wsocketversion() {
  # 1. Verificar se .env existe
  # 2. Carregar valor atual (se existir)
  # 3. Mostrar valor atual
  # 4. Solicitar novo valor
  # 5. Validar formato JSON array com 3 números
  # 6. Atualizar no .env (usar sed para substituir ou adicionar)
  # 7. Confirmar alteração
  # 8. Reiniciar container backend
  # 9. Verificar logs
}
```

### Validação Necessária

1. **Formato JSON válido**
2. **Array com exatamente 3 elementos**
3. **Todos os elementos são números**
4. **Exemplo válido:** `[2,3000,1030831524]`
5. **Exemplo inválido:** `"2.3000.1030831524"`, `[2,3000]`, `[2,3000,1030831524,5]`

### Atualização no .env

**Cenário 1: Variável já existe**
```bash
# Usar sed para substituir linha existente
sed -i "s/^WA_WSOCKETVERSION=.*/WA_WSOCKETVERSION=$NEW_VALUE/" "$APP_DIR/.env"
```

**Cenário 2: Variável não existe**
```bash
# Adicionar no final do arquivo
echo "WA_WSOCKETVERSION=$NEW_VALUE" >> "$APP_DIR/.env"
```

**Melhor abordagem: Combinar ambos**
```bash
# Se existe, substituir; se não, adicionar
if grep -q "^WA_WSOCKETVERSION=" "$APP_DIR/.env"; then
  sed -i "s/^WA_WSOCKETVERSION=.*/WA_WSOCKETVERSION=$NEW_VALUE/" "$APP_DIR/.env"
else
  echo "WA_WSOCKETVERSION=$NEW_VALUE" >> "$APP_DIR/.env"
fi
```

### Reinicialização do Container

```bash
cd "$APP_DIR"
docker compose restart backend
# OU
docker compose stop backend && docker compose up -d backend
```

**Recomendação:** Usar `docker compose restart backend` (mais simples e preserva volumes)

## 📋 Integração no Menu

### 1. Adicionar no `show_maintenance_menu()`

Na seção `🔧 MANUTENÇÃO`, após a opção `[26]`:

```bash
echo "     ${COLOR_GREEN}[27]${COLOR_RESET} 📱 Alterar Versão WhatsApp Web Socket (WA_WSOCKETVERSION)"
```

### 2. Adicionar no `run_maintenance_menu()`

No switch/case, após o case 26:

```bash
27)
  update_wa_wsocketversion
  ;;
```

## 🔧 Considerações Técnicas

### 1. **Validação de Entrada**

- Usar `jq` se disponível para validar JSON
- OU usar `python3 -m json.tool` para validar
- OU validação manual com regex/sed
- Validar que é array, tem 3 elementos, todos numéricos

### 2. **Escape de Caracteres Especiais**

- Array JSON pode conter `[`, `]`, `,`
- Sed precisa escapar corretamente
- Considerar usar delimitador diferente no sed (ex: `|` ao invés de `/`)

### 3. **Feedback ao Usuário**

- Mostrar valor atual antes de pedir novo
- Mostrar exemplo de formato esperado
- Confirmar antes de aplicar
- Mostrar sucesso/erro
- Opção de ver logs após reiniciar

### 4. **Tratamento de Erros**

- Validar se .env existe e é editável
- Validar formato antes de salvar
- Validar se container backend existe
- Capturar erros do docker compose

## 📝 Fluxo Sugerido

1. ✅ Verificar instalação válida
2. ✅ Carregar valor atual do .env (ou mostrar "não configurado")
3. ✅ Mostrar valor atual e formato esperado
4. ✅ Solicitar novo valor
5. ✅ Validar formato (JSON array, 3 números)
6. ✅ Confirmar alteração
7. ✅ Fazer backup do .env (opcional, mas recomendado)
8. ✅ Atualizar no .env
9. ✅ Verificar se foi salvo corretamente
10. ✅ Reiniciar container backend
11. ✅ Mostrar mensagem de sucesso
12. ✅ Opcional: Mostrar logs recentes do backend

## ⚠️ Cuidados

1. **Não remover a variável se usuário deixar em branco** - perguntar se quer remover ou cancelar
2. **Validar acesso ao .env** - verificar permissões
3. **Confirmar antes de reiniciar** - reiniciar pode causar downtime
4. **Mostrar instruções claras** - formato esperado deve estar bem explicado
5. **Considerar backup automático** - salvar .env antes de alterar

## 🎨 Exemplo de Interface

```
═══════════════════════════════════════════════════
  📱 Alterar Versão WhatsApp Web Socket
═══════════════════════════════════════════════════

Versão atual: WA_WSOCKETVERSION=[2,3000,1030831524]

Formato esperado: Array JSON com 3 números
Exemplo: [2,3000,1030831524]

Digite a nova versão (ou deixe em branco para cancelar):
```

## 📊 Nível de Dificuldade

- **Dificuldade:** ⭐⭐ (Média)
- **Complexidade:** Baixa-Média
- **Riscos:** Baixos (alteração isolada, fácil de reverter)
- **Tempo estimado:** 30-45 minutos

## ✅ Pontos Positivos

- Função isolada e bem definida
- Não afeta outras partes do sistema
- Fácil de testar
- Útil para resolução de problemas específicos

## 🔄 Próximos Passos

1. Implementar função `update_wa_wsocketversion()`
2. Adicionar validação robusta
3. Integrar no menu de manutenção
4. Testar em ambiente de desenvolvimento
5. Adicionar mensagens de ajuda e confirmação

---

**Data:** 2025-12-30  
**Status:** Análise completa - Pronto para implementação

