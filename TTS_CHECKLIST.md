# ✅ Checklist - Implementação TTS

## 📋 Status Geral

- [x] **Backend implementado**
- [x] **Frontend implementado**
- [x] **Documentação criada**
- [x] **Piper instalado em DEV**
- [x] **Testado em DEV**
- [ ] **Deployado em PROD**
- [ ] **Testado em PROD**

---

## 🔧 Desenvolvimento (Windows)

### Instalação
- [x] Python 3.11 instalado
- [x] Biblioteca C++ instalada
- [x] Piper TTS instalado (`pip install piper-tts`)
- [x] Modelo PT-BR baixado (63MB)
- [x] Arquivo de configuração baixado (.json)
- [x] Script de teste criado (`test-tts-service.js`)
- [x] Teste executado com sucesso

### Backend - Melhorias Aplicadas (25/01/2026)
- [x] Usar `--input_file` ao invés de redirecionamento `<` (mais compatível)
- [x] Adicionar retry em caso de falha (2 tentativas)
- [x] Validar tamanho do texto (limite de 5000 caracteres)
- [x] Timeout dinâmico baseado no tamanho do texto
- [x] Validação de texto vazio
- [x] Método `cleanupFiles` para limpeza organizada
- [x] Aspas nos caminhos do ffmpeg (suporta espaços)
- [x] Mensagens de erro mais descritivas

### Backend
- [x] Services criados:
  - [x] `TTSFactory.ts`
  - [x] `PiperTTSService.ts` (melhorado)
  - [x] `OpenAITTSService.ts`
  - [x] `AzureTTSService.ts`
- [x] Controller atualizado (`CompanyController.ts`)
- [x] Service atualizado (`UpdateCompanyService.ts`)
- [x] Migration criada (`add-tts-to-companies.ts`)
- [x] Migration executada (`npm run db:migrate`) ✅ Já executada!
- [ ] Backend reiniciado
- [ ] Logs verificados

### Frontend
- [x] Componente criado (`TTSSettings.js`)
- [x] Node atualizado (`iaAgentNode.js`)
- [x] Modal atualizado (`FlowBuilderAddIAAgentModal/index.js`)
- [ ] Frontend reiniciado
- [ ] Cache limpo (Ctrl+Shift+Del)
- [ ] Interface testada

### Testes em DEV
- [x] Teste unitário do PiperTTSService
- [x] Teste de texto normal
- [x] Teste de texto vazio (deve falhar)
- [x] Teste de texto longo (deve truncar)
- [ ] Configurar TTS na interface (Administração → Configurações)
- [ ] Testar botão "Testar TTS"
- [ ] Habilitar TTS em um node do FlowBuilder
- [ ] Iniciar conversa de teste
- [ ] Verificar se áudio é gerado
- [ ] Verificar se áudio toca
- [ ] Testar com Piper
- [ ] Testar com OpenAI (se tiver API Key)
- [ ] Testar com Azure (se tiver API Key)

---

## 🚀 Produção (Docker)

### Preparação
- [x] Dockerfile atualizado
- [x] Scripts de deploy criados:
  - [x] `deploy-tts.sh` (Linux/Mac)
  - [x] `deploy-tts.ps1` (Windows)
- [ ] Backup do banco criado (opcional)

### Deploy
- [ ] Código commitado no Git
- [ ] Código enviado para repositório (`git push`)
- [ ] Servidor de produção atualizado (`git pull`)
- [ ] Script de deploy executado:
  - [ ] Windows: `.\deploy-tts.ps1`
  - [ ] Linux/Mac: `./deploy-tts.sh`
- [ ] Container rebuilded
- [ ] Migration executada
- [ ] Backend reiniciado
- [ ] Logs verificados

### Verificação
- [ ] Piper instalado no container
- [ ] Modelo PT-BR baixado no container
- [ ] Variável `PIPER_MODELS_DIR` configurada
- [ ] Backend iniciou sem erros
- [ ] Logs mostram "Piper está disponível"

### Testes em PROD
- [ ] Acessar interface de produção
- [ ] Configurar TTS (Administração → Configurações)
- [ ] Testar botão "Testar TTS"
- [ ] Habilitar TTS em um node
- [ ] Testar conversa real
- [ ] Verificar áudio no WhatsApp (se aplicável)
- [ ] Monitorar logs por 24h

---

## 📚 Documentação

### Criada
- [x] `SETUP_DEV_TTS.md` - Setup para desenvolvimento
- [x] `DEPLOYMENT_TTS.md` - Deploy para produção
- [x] `GUIA_RAPIDO_TTS.md` - Guia para usuários
- [x] `COMO_CONFIGURAR_TTS_INTERFACE.md` - Passo a passo da interface
- [x] `TTS_RESUMO_INSTALACAO.md` - Resumo da instalação
- [x] `TTS_CHECKLIST.md` - Este checklist

### Revisão
- [ ] Documentação revisada
- [ ] Links verificados
- [ ] Exemplos testados
- [ ] Screenshots adicionados (opcional)

---

## 🎯 Próximos Passos

### Agora (DEV) - Ações do Usuário
1. [x] Executar migration: `npm run db:migrate` ✅ Já executada!
2. [ ] Reiniciar backend: Pare o processo atual e execute `npm run dev`
3. [ ] Reiniciar frontend: Execute `npm start` na pasta frontend
4. [ ] Limpar cache do navegador: Ctrl+Shift+Del
5. [ ] Testar na interface:
   - Acessar Administração → Configurações → TTS
   - Configurar provedor Piper
   - Testar botão "Testar TTS"
   - Habilitar TTS em um node do FlowBuilder
   - Enviar mensagem e verificar se áudio é gerado

### Depois (PROD)
1. [ ] Commitar código
2. [ ] Fazer push para repositório
3. [ ] Executar script de deploy
4. [ ] Testar em produção

### Futuro (Melhorias)
- [x] Controle de velocidade da fala (--length-scale) ✅
- [x] Controle de expressividade (--noise-scale) ✅
- [x] Pausa entre frases (--sentence-silence) ✅
- [x] Voz feminina PT-BR (Dii - OpenVoiceOS) ✅ Implementada em 26/01/2026
- [ ] Cache de áudios (evitar regerar o mesmo texto)
- [ ] Suporte a SSML (controle avançado de fala)
- [ ] Estatísticas de uso de TTS
- [ ] Limite de caracteres por mês (controle de custo)

---

## 🐛 Troubleshooting

### Se algo der errado em DEV
1. [ ] Verificar logs do backend (terminal)
2. [ ] Verificar Console do navegador (F12)
3. [ ] Verificar se migration foi executada
4. [ ] Verificar se Piper está instalado: `python -c "import piper; print('OK')"`
5. [ ] Verificar se modelo existe: `dir backend\piper-models`

### Se algo der errado em PROD
1. [ ] Verificar logs: `docker-compose logs backend | grep -i tts`
2. [ ] Verificar container: `docker-compose ps`
3. [ ] Verificar modelo: `docker-compose exec backend ls -la /backend/piper-models`
4. [ ] Rebuildar: `docker-compose build --no-cache backend`
5. [ ] Consultar `DEPLOYMENT_TTS.md`

---

## 📊 Métricas de Sucesso

### DEV
- [ ] Áudio gerado com sucesso
- [ ] Tamanho do áudio > 100KB
- [ ] Áudio toca no navegador
- [ ] Sem erros no console
- [ ] Sem erros nos logs

### PROD
- [ ] Container inicia sem erros
- [ ] Piper disponível no container
- [ ] Áudio gerado em conversa real
- [ ] Áudio enviado no WhatsApp
- [ ] Usuários conseguem ouvir

---

## 🎉 Conclusão

Quando todos os itens estiverem marcados, o TTS estará **100% funcional** em produção!

**Status Atual:** 🟡 Instalado em DEV, aguardando testes

**Próximo Passo:** Executar migration e testar na interface

---

**Última atualização:** 25/01/2026
**Responsável:** [Seu Nome]
