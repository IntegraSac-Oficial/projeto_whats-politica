# 🔊 Guia Rápido - TTS (Text-to-Speech)

## O que é TTS?

TTS (Text-to-Speech) converte as mensagens de texto do seu chatbot em áudio, permitindo que os usuários **ouçam** as respostas ao invés de apenas ler.

## 🎯 Quando usar?

- Atendimento por telefone/voz
- Acessibilidade para deficientes visuais
- Mensagens de áudio no WhatsApp
- Experiência mais humanizada

## 🚀 Como configurar (3 passos)

### 1️⃣ Configurar na Empresa

1. Acesse **Administração** (ícone de engrenagem)
2. Clique em **Configurações**
3. Vá na aba **"TTS (Áudio)"**
4. Configure:

   **Opção A - Piper (Grátis, Local)**
   - Provedor: `Piper`
   - Voz: `pt_BR-faber-medium` (voz masculina brasileira)
   - Formato: `MP3`
   - ✅ Sem custo, boa qualidade

   **Opção B - OpenAI (Pago, Melhor Qualidade)**
   - Provedor: `OpenAI`
   - API Key: Sua chave da OpenAI (começa com `sk-...`)
   - Voz: `alloy`, `echo`, `fable`, `onyx`, `nova`, `shimmer`
   - Formato: `MP3`
   - 💰 ~$15 por 1 milhão de caracteres

   **Opção C - Azure (Pago, Muitas Vozes)**
   - Provedor: `Azure`
   - API Key: Sua chave do Azure Speech
   - Region: `brazilsouth` (ou sua região)
   - Voz: `pt-BR-FranciscaNeural`, `pt-BR-AntonioNeural`, etc.
   - Formato: `MP3`
   - 💰 Preço variável

5. Clique em **"Salvar"**

### 2️⃣ Habilitar no FlowBuilder

1. Abra o **FlowBuilder**
2. Edite um node **"Agente IA"** ou **"Classificador"**
3. Vá na aba **"TTS"** (última aba, ícone de alto-falante 🔊)
4. Ative o switch **"Habilitar TTS"**
5. Escolha:
   - ✅ **"Usar Configuração da Empresa"** (recomendado)
   - Ou configure específico para este node
6. Clique em **"Salvar"**

### 3️⃣ Testar

1. Inicie uma conversa com o chatbot
2. Quando o Agente IA responder, você verá:
   - 📝 Texto da resposta
   - 🔊 Botão de áudio (se TTS estiver ativo)
3. Clique no áudio para ouvir

## 📊 Comparação de Provedores

| Provedor | Custo | Qualidade | Velocidade | Vozes PT-BR |
|----------|-------|-----------|------------|-------------|
| **Piper** | Grátis | Boa | Rápida | 1 (masculina) |
| **OpenAI** | $15/1M chars | Excelente | Média | 6 (neutras) |
| **Azure** | Variável | Alta | Média | 10+ (M/F) |

## 💡 Dicas

### Para começar
- Use **Piper** para testar sem custo
- Depois migre para OpenAI/Azure se precisar de mais qualidade

### Para economizar
- Habilite TTS apenas nos nodes importantes
- Use Piper para mensagens simples
- Use OpenAI/Azure para mensagens críticas

### Para melhor experiência
- Formato **MP3** é menor e mais compatível
- Vozes **Neural** (Azure) são mais naturais
- Teste diferentes vozes para achar a ideal

## 🔧 Configurações Avançadas

### Por Node (FlowBuilder)

Você pode configurar TTS diferente para cada node:

1. Node de boas-vindas: Piper (grátis)
2. Node de vendas: OpenAI (qualidade alta)
3. Node de suporte: Azure (voz específica)

### Formato de Áudio

- **MP3**: Menor, mais compatível (recomendado)
- **WAV**: Maior, sem compressão
- **OGG**: Menor, boa qualidade

### Velocidade da Fala

- **Piper**: Velocidade fixa
- **OpenAI**: `speed` de 0.25 a 4.0 (padrão: 1.0)
- **Azure**: Controle via SSML

## ❓ Perguntas Frequentes

### O áudio fica salvo?

Não, o áudio é temporário e deletado após 30 segundos.

### Posso usar em produção?

Sim! O sistema está pronto para produção.

### Qual o melhor provedor?

- **Iniciante**: Piper (grátis)
- **Qualidade**: OpenAI
- **Variedade**: Azure

### Como obter API Keys?

- **OpenAI**: https://platform.openai.com/api-keys
- **Azure**: https://portal.azure.com → Speech Services

### Funciona offline?

Apenas o **Piper** funciona offline. OpenAI e Azure precisam de internet.

## 🆘 Problemas Comuns

### "TTS não está disponível"

✅ Verifique se configurou na empresa (Administração → Configurações → TTS)

### "Erro ao gerar áudio"

✅ Verifique:
- API Key está correta
- Provedor está ativo
- Logs do backend: `docker-compose logs backend | grep TTS`

### "Áudio não toca"

✅ Verifique:
- Formato do áudio (use MP3)
- Navegador suporta áudio
- Console do navegador (F12) para erros

## 📞 Suporte

Para mais detalhes técnicos, consulte:
- **Setup Dev**: `SETUP_DEV_TTS.md`
- **Deployment**: `DEPLOYMENT_TTS.md`

---

**Última atualização:** 25/01/2026
