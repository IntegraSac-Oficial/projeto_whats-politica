# 🎯 Como Configurar TTS na Interface

## 📍 Onde Configurar

### 1. Configuração Global da Empresa

**Caminho:** Administração → Configurações → Aba "TTS (Áudio)"

**O que você verá:**

```
┌─────────────────────────────────────────────────────────┐
│ Configurações de TTS (Text-to-Speech)                  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Provedor TTS:                                          │
│ ┌─────────────────────────────────────────────┐       │
│ │ [Desabilitado ▼]                            │       │
│ │  - Desabilitado                             │       │
│ │  - Piper (Local - Grátis)                   │       │
│ │  - OpenAI                                   │       │
│ │  - Azure                                    │       │
│ └─────────────────────────────────────────────┘       │
│                                                         │
│ (Campos aparecem conforme o provedor escolhido)        │
│                                                         │
│ [Salvar]  [Testar TTS]                                │
└─────────────────────────────────────────────────────────┘
```

### 2. Configuração por Node (FlowBuilder)

**Caminho:** FlowBuilder → Editar Node "Agente IA" → Aba "TTS" (🔊)

**O que você verá:**

```
┌─────────────────────────────────────────────────────────┐
│ Configurações de TTS                                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ ☐ Habilitar TTS para este node                        │
│                                                         │
│ ☑ Usar configuração da empresa                        │
│                                                         │
│ (Ou configure específico para este node)               │
│                                                         │
│ [Salvar]                                               │
└─────────────────────────────────────────────────────────┘
```

## 🔧 Passo a Passo - Configuração Inicial

### Opção 1: Piper (Recomendado para começar)

1. Acesse **Administração** (ícone ⚙️ no menu lateral)
2. Clique em **"Configurações"**
3. Clique na aba **"TTS (Áudio)"** (última aba)
4. Em **"Provedor TTS"**, selecione: **"Piper (Local - Grátis)"**
5. Em **"Voz"**, selecione: **"pt_BR-faber-medium"**
6. Em **"Formato de Áudio"**, selecione: **"MP3"**
7. Clique em **"Testar TTS"** para ouvir um exemplo
8. Se estiver OK, clique em **"Salvar"**

✅ **Pronto!** Agora você tem TTS configurado gratuitamente.

### Opção 2: OpenAI (Melhor qualidade)

1. Obtenha sua API Key em: https://platform.openai.com/api-keys
2. Acesse **Administração → Configurações → TTS**
3. Em **"Provedor TTS"**, selecione: **"OpenAI"**
4. Em **"API Key"**, cole sua chave (começa com `sk-...`)
5. Em **"Voz"**, escolha uma:
   - `alloy` - Voz neutra
   - `echo` - Voz masculina
   - `fable` - Voz britânica
   - `onyx` - Voz grave
   - `nova` - Voz feminina
   - `shimmer` - Voz suave
6. Em **"Formato"**, selecione: **"MP3"**
7. (Opcional) Em **"Velocidade"**, ajuste de 0.25 a 4.0 (padrão: 1.0)
8. Clique em **"Testar TTS"**
9. Se estiver OK, clique em **"Salvar"**

💰 **Custo:** ~$15 por 1 milhão de caracteres

### Opção 3: Azure (Muitas vozes)

1. Crie um serviço Speech no Azure Portal
2. Copie a **API Key** e a **Region** (ex: `brazilsouth`)
3. Acesse **Administração → Configurações → TTS**
4. Em **"Provedor TTS"**, selecione: **"Azure"**
5. Em **"API Key"**, cole sua chave
6. Em **"Region"**, digite sua região (ex: `brazilsouth`)
7. Em **"Voz"**, escolha uma:
   - `pt-BR-FranciscaNeural` - Voz feminina brasileira
   - `pt-BR-AntonioNeural` - Voz masculina brasileira
   - `pt-BR-BrendaNeural` - Voz feminina jovem
   - E muitas outras...
8. Em **"Formato"**, selecione: **"MP3"**
9. Clique em **"Testar TTS"**
10. Se estiver OK, clique em **"Salvar"**

💰 **Custo:** Variável, consultar Azure Pricing

## 🎨 Habilitar TTS em um Node

Depois de configurar na empresa, você precisa habilitar nos nodes:

1. Abra o **FlowBuilder**
2. Clique em um node **"Agente IA"** ou **"Classificador"**
3. Clique na aba **"TTS"** (🔊) - é a última aba
4. Marque o checkbox: **"Habilitar TTS para este node"**
5. Deixe marcado: **"Usar configuração da empresa"**
6. Clique em **"Salvar"**

✅ **Pronto!** Agora as respostas deste node terão áudio.

## 🎯 Configuração Avançada por Node

Se quiser usar uma voz diferente em um node específico:

1. Edite o node no FlowBuilder
2. Vá na aba **"TTS"**
3. Marque: **"Habilitar TTS para este node"**
4. **Desmarque**: "Usar configuração da empresa"
5. Configure:
   - Provedor (pode ser diferente da empresa)
   - Voz específica
   - Formato
6. Clique em **"Salvar"**

**Exemplo de uso:**
- Node de boas-vindas: Piper (grátis)
- Node de vendas: OpenAI voz `nova` (feminina, qualidade alta)
- Node de suporte: Azure voz `pt-BR-AntonioNeural` (masculina)

## 🧪 Como Testar

### Teste 1: Botão "Testar TTS"

1. Configure o TTS em **Administração → Configurações → TTS**
2. Clique no botão **"Testar TTS"**
3. Um áudio de teste será gerado e tocado
4. Se ouvir o áudio, está funcionando!

### Teste 2: Conversa Real

1. Configure TTS na empresa
2. Habilite TTS em um node do FlowBuilder
3. Inicie uma conversa com o chatbot
4. Quando o Agente IA responder:
   - Você verá o texto da resposta
   - E um player de áudio (🔊)
5. Clique no player para ouvir

## ❓ Perguntas Frequentes

### Não vejo a aba "TTS" nas configurações

**Solução:**
- Verifique se o backend foi atualizado
- Execute a migration: `npm run db:migrate`
- Reinicie o backend

### Não vejo a aba "TTS" no node do FlowBuilder

**Solução:**
- Limpe o cache do navegador (Ctrl+Shift+Del)
- Recarregue a página (Ctrl+F5)
- Verifique se o frontend foi atualizado

### O botão "Testar TTS" não funciona

**Solução:**
- Verifique se salvou a configuração antes
- Abra o Console do navegador (F12) e veja erros
- Verifique os logs do backend: `npm run dev` ou `docker-compose logs backend`

### O áudio não toca na conversa

**Solução:**
- Verifique se habilitou TTS no node
- Verifique se o provedor está configurado
- Veja o Console do navegador (F12) para erros
- Verifique se o formato é MP3 (mais compatível)

### Erro: "API Key inválida"

**Solução:**
- Verifique se copiou a chave completa
- OpenAI: chave começa com `sk-...`
- Azure: chave é alfanumérica
- Verifique se a chave tem permissões de TTS

### Erro: "Piper não está disponível"

**Solução:**
- Em desenvolvimento: `pip install piper-tts`
- Em produção: Execute `deploy-tts.ps1` ou `deploy-tts.sh`
- Verifique logs: `docker-compose logs backend | grep -i piper`

## 📊 Qual Provedor Escolher?

| Situação | Provedor Recomendado |
|----------|---------------------|
| Começando agora | **Piper** (grátis) |
| Quer melhor qualidade | **OpenAI** |
| Precisa de muitas vozes | **Azure** |
| Orçamento limitado | **Piper** |
| Atendimento premium | **OpenAI** ou **Azure** |
| Offline/sem internet | **Piper** (único que funciona offline) |

## 🎯 Dica Final

**Comece simples:**
1. Configure **Piper** na empresa (grátis)
2. Habilite TTS em **1 node** apenas
3. Teste com uma conversa real
4. Se gostar, habilite em mais nodes
5. Se precisar de mais qualidade, migre para OpenAI/Azure

---

**Última atualização:** 25/01/2026
