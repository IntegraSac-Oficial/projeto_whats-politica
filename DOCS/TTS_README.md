# 🔊 Sistema TTS (Text-to-Speech)

Sistema completo de conversão de texto em áudio para o HelpChats V2, com suporte a múltiplos provedores.

## 📚 Documentação

### 🚀 Início Rápido
- **[Guia Rápido](GUIA_RAPIDO_TTS.md)** - Para usuários finais (3 passos)
- **[Como Configurar na Interface](COMO_CONFIGURAR_TTS_INTERFACE.md)** - Passo a passo visual

### 🔧 Técnica
- **[Setup Desenvolvimento](SETUP_DEV_TTS.md)** - Configurar ambiente local
- **[Deploy Produção](DEPLOYMENT_TTS.md)** - Deploy com Docker
- **[Checklist](TTS_CHECKLIST.md)** - Acompanhar progresso
- **[Resumo da Instalação](TTS_RESUMO_INSTALACAO.md)** - O que foi feito

## 🎯 O que é?

Sistema que converte as respostas de texto do chatbot em áudio, permitindo:
- Atendimento por voz/telefone
- Mensagens de áudio no WhatsApp
- Acessibilidade para deficientes visuais
- Experiência mais humanizada

## ✨ Funcionalidades

### Provedores Suportados
- **Piper TTS** - Local, gratuito, boa qualidade
- **OpenAI TTS** - API, qualidade excelente (~$15/1M chars)
- **Azure TTS** - API, muitas vozes, qualidade alta

### Configuração
- **Global** - Configure uma vez para toda empresa
- **Por Node** - Configure diferente para cada node do FlowBuilder
- **Flexível** - Misture provedores conforme necessidade

### Formatos
- MP3 (recomendado - menor, compatível)
- WAV (sem compressão)
- OGG (boa qualidade, menor)

## 🚀 Como Usar

### 1. Configurar na Empresa
```
Administração → Configurações → TTS (Áudio)
```
Escolha o provedor, configure e salve.

### 2. Habilitar no FlowBuilder
```
FlowBuilder → Editar Node → Aba TTS → Habilitar
```
Marque "Usar configuração da empresa".

### 3. Testar
Inicie uma conversa e ouça o áudio gerado!

## 📊 Comparação de Provedores

| Provedor | Custo | Qualidade | Velocidade | Vozes PT-BR |
|----------|-------|-----------|------------|-------------|
| Piper | Grátis | Boa | Rápida | 1 |
| OpenAI | $15/1M | Excelente | Média | 6 |
| Azure | Variável | Alta | Média | 10+ |

## 🔧 Instalação

### Desenvolvimento
```bash
# Instalar Piper
pip install piper-tts

# Baixar modelo PT-BR
piper --download-dir piper-models --model pt_BR-faber-medium

# Testar
python test-piper.py
```

### Produção
```bash
# Windows
.\deploy-tts.ps1

# Linux/Mac
./deploy-tts.sh
```

## 📁 Estrutura de Arquivos

```
backend/
├── src/
│   ├── services/
│   │   └── TTSService/
│   │       ├── TTSFactory.ts          # Factory de providers
│   │       ├── PiperTTSService.ts     # Implementação Piper
│   │       ├── OpenAITTSService.ts    # Implementação OpenAI
│   │       └── AzureTTSService.ts     # Implementação Azure
│   ├── controllers/
│   │   └── CompanyController.ts       # Endpoint de teste
│   └── database/
│       └── migrations/
│           └── add-tts-to-companies.ts
├── piper-models/                      # Modelos do Piper
│   ├── pt_BR-faber-medium.onnx
│   └── pt_BR-faber-medium.onnx.json
└── test-piper.py                      # Script de teste

frontend/
└── src/
    ├── components/
    │   ├── Settings/
    │   │   └── TTSSettings.js         # Config na empresa
    │   └── FlowBuilderAddIAAgentModal/
    │       └── index.js               # Modal com TTS
    └── pages/
        └── FlowBuilderConfig/
            └── nodes/
                └── iaAgentNode.js     # Node com aba TTS

docs/
├── GUIA_RAPIDO_TTS.md                 # Guia para usuários
├── COMO_CONFIGURAR_TTS_INTERFACE.md   # Passo a passo
├── SETUP_DEV_TTS.md                   # Setup desenvolvimento
├── DEPLOYMENT_TTS.md                  # Deploy produção
├── TTS_CHECKLIST.md                   # Checklist
├── TTS_RESUMO_INSTALACAO.md           # Resumo
└── TTS_README.md                      # Este arquivo

scripts/
├── deploy-tts.sh                      # Deploy Linux/Mac
└── deploy-tts.ps1                     # Deploy Windows
```

## 🧪 Testes

### Teste Rápido (Python)
```bash
python test-piper.py
```

### Teste na Interface
1. Configure TTS em Administração → Configurações
2. Clique em "Testar TTS"
3. Ouça o áudio de teste

### Teste em Conversa
1. Habilite TTS em um node
2. Inicie conversa com o chatbot
3. Verifique se o áudio é gerado

## 🐛 Troubleshooting

### Piper não encontrado
```bash
pip install piper-tts
```

### Modelo não encontrado
```bash
piper --download-dir piper-models --model pt_BR-faber-medium
```

### Erro no Docker
```bash
docker-compose build --no-cache backend
docker-compose up -d backend
```

### Mais problemas?
Consulte [DEPLOYMENT_TTS.md](DEPLOYMENT_TTS.md) seção "Troubleshooting"

## 📈 Performance

- **Piper**: ~1-3 segundos por mensagem
- **OpenAI**: ~2-5 segundos por mensagem
- **Azure**: ~2-5 segundos por mensagem

Tamanho médio: 10-50KB (MP3)

## 🔐 Segurança

- API Keys nunca são commitadas
- Áudios temporários deletados após 30s
- Suporte a variáveis de ambiente

## 🆘 Suporte

### Documentação Externa
- [Piper TTS](https://github.com/rhasspy/piper)
- [OpenAI TTS](https://platform.openai.com/docs/guides/text-to-speech)
- [Azure TTS](https://learn.microsoft.com/azure/cognitive-services/speech-service/)

### Documentação Interna
Consulte os arquivos na pasta `docs/` (listados acima)

## 🎯 Roadmap

### ✅ Implementado
- [x] Suporte a Piper, OpenAI e Azure
- [x] Configuração global e por node
- [x] Múltiplos formatos (MP3, WAV, OGG)
- [x] Integração com FlowBuilder
- [x] Documentação completa

### 🔜 Futuro
- [ ] Cache de áudios
- [ ] Mais vozes do Piper
- [ ] Suporte a SSML
- [ ] Estatísticas de uso
- [ ] Controle de custos

## 📝 Changelog

### v1.0.0 (25/01/2026)
- Implementação inicial
- Suporte a Piper, OpenAI e Azure
- Configuração na interface
- Integração com FlowBuilder
- Documentação completa

## 📄 Licença

Este código faz parte do HelpChats V2.

---

**Última atualização:** 25/01/2026
**Versão:** 1.0.0
**Status:** ✅ Pronto para produção
