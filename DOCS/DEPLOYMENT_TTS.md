# 🔊 Guia de Deployment - TTS (Text-to-Speech)

## 📦 O que foi implementado

Sistema híbrido de conversão de texto em áudio com suporte a:
- **Piper TTS** (Local, gratuito, boa qualidade)
- **OpenAI TTS** (API, qualidade excelente, ~$15/1M caracteres)
- **Azure TTS** (API, qualidade alta, usa credenciais existentes)

## 🚀 Deploy em Produção (Docker)

### 1. Atualizar o código

```bash
cd /caminho/do/projeto
git pull origin main
```

### 2. Rebuildar o container do backend

```bash
docker-compose build backend
```

**O que acontece no build:**
- Instala Python3, pip, espeak-ng
- Instala piper-tts via pip
- Baixa modelo PT-BR (pt_BR-faber-medium)
- Configura variável `PIPER_MODELS_DIR=/backend/piper-models`

### 3. Executar migration do banco

```bash
docker-compose exec backend npm run db:migrate
```

**Migration executada:**
- Adiciona coluna `ttsProvider` (STRING, default 'disabled')
- Adiciona coluna `ttsConfig` (JSON)

### 4. Reiniciar o backend

```bash
docker-compose up -d backend
```

### 5. Verificar logs

```bash
docker-compose logs -f backend | grep -i "tts\|piper"
```

**Logs esperados:**
```
[TTS Factory] Criando provider: piper
[Piper TTS] Piper está disponível
[TTS] ✅ Áudio gerado com sucesso
```

## ⚙️ Configuração Pós-Deploy

### 1. Configurar TTS na Empresa

1. Acesse **Administração → Configurações**
2. Clique na aba **"TTS (Áudio)"**
3. Configure:
   - **Provedor**: Escolha entre Piper/OpenAI/Azure
   - **Voz**: Selecione a voz desejada
   - **API Keys**: Configure se usar OpenAI ou Azure
   - **Formato**: MP3 (recomendado)
4. Clique em **"Salvar"**

### 2. Habilitar TTS nos Nodes do FlowBuilder

1. Abra o **FlowBuilder**
2. Edite um node **"Agente IA"**
3. Vá na aba **"TTS"** (6ª aba)
4. Ative o switch **"Habilitar TTS"**
5. Escolha:
   - **"Usar Configuração da Empresa"** (usa config global)
   - Ou configure específico para o node
6. Clique em **"Salvar"**

## 🧪 Testes

### Testar Piper (Local - Grátis)

```bash
# Dentro do container
docker-compose exec backend sh
piper --model pt_BR-faber-medium --output_file test.wav <<< "Olá, este é um teste"
exit
```

### Testar via API

```bash
# Testar endpoint de teste TTS
curl -X POST http://localhost:8080/api/companies/1/test-tts \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "piper",
    "config": {
      "voice": "pt_BR-faber-medium"
    }
  }'
```

## 🔧 Troubleshooting

### Problema: "Piper não está instalado"

**Solução:**
```bash
# Rebuildar o container
docker-compose build --no-cache backend
docker-compose up -d backend
```

### Problema: "Provider não está disponível"

**Verificar:**
1. Logs do container: `docker-compose logs backend | grep -i piper`
2. Variável de ambiente: `docker-compose exec backend env | grep PIPER`
3. Modelo baixado: `docker-compose exec backend ls -la /backend/piper-models`

**Solução:**
```bash
# Baixar modelo manualmente
docker-compose exec backend piper --download-dir /backend/piper-models --model pt_BR-faber-medium
```

### Problema: "OpenAI API Key inválida"

**Verificar:**
1. API Key está correta (começa com `sk-...`)
2. Conta OpenAI tem créditos
3. API Key tem permissão para TTS

### Problema: "Azure não funciona"

**Verificar:**
1. API Key do Azure está correta
2. Region está correta (ex: `brazilsouth`, `eastus`)
3. Serviço Azure Speech está ativo

## 📊 Monitoramento

### Logs importantes

```bash
# Ver logs de TTS
docker-compose logs -f backend | grep "\[TTS"

# Ver logs de geração de áudio
docker-compose logs -f backend | grep "Áudio gerado\|TTS enviado"

# Ver erros
docker-compose logs -f backend | grep "ERROR.*TTS"
```

### Métricas

- **Tempo de geração**: ~1-3 segundos (Piper), ~2-5 segundos (OpenAI/Azure)
- **Tamanho do áudio**: ~10-50KB por mensagem (MP3)
- **Custo**: $0 (Piper), ~$0.015/1K caracteres (OpenAI), variável (Azure)

## 🔐 Segurança

### API Keys

- **Nunca commitar** API Keys no código
- Usar variáveis de ambiente ou configuração da empresa
- Rotacionar keys periodicamente

### Arquivos temporários

- Áudios são salvos em `/backend/public/temp`
- Removidos automaticamente após 30 segundos
- Não persistem entre restarts

## 📈 Performance

### Otimizações

1. **Piper** é mais rápido que APIs externas
2. **Cache** de áudios pode ser implementado futuramente
3. **Compressão** MP3 reduz tamanho em ~90% vs WAV

### Limites

- **Piper**: Sem limite, roda localmente
- **OpenAI**: Rate limit de API (50 req/min padrão)
- **Azure**: Rate limit de API (20 req/s padrão)

## 🆘 Suporte

### Documentação

- Piper TTS: https://github.com/rhasspy/piper
- OpenAI TTS: https://platform.openai.com/docs/guides/text-to-speech
- Azure TTS: https://learn.microsoft.com/azure/cognitive-services/speech-service/

### Contato

Para problemas ou dúvidas, verificar:
1. Logs do backend
2. Configuração da empresa
3. Configuração do node
4. Este guia de troubleshooting

---

**Última atualização:** 25/01/2026
**Versão:** 1.0.0
