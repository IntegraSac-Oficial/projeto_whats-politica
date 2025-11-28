# Análise: Problema de Imagem de Contato Não Carregada
**Data da Análise:** 26/11/2025 18:05  
**Ambiente:** Staging

---

## 🔍 Problema Identificado

### Sintoma:
- **Imagens de perfil dos contatos não estão sendo carregadas**
- Todos os contatos estão usando a imagem padrão: `https://v3.nowai.com.br/nopicture.png`
- O campo `urlPicture` e `profilePicUrl` estão sempre como "nopicture.png"

---

## 🔎 Análise dos Logs

### 1. Evento PushName Não Processado (CAUSA RAIZ)

**Logs do WhatsMeow Service:**
```
[WhatsMeow] ⚠️ Evento desconhecido recebido para WhatsApp ID 3: *events.PushName
```

**Problema:**
- O evento `*events.PushName` está sendo **recebido** pelo whatsmeow-service
- Mas está sendo marcado como **"desconhecido"** e **NÃO está sendo processado**
- O evento PushName do WhatsApp contém informações sobre:
  - Nome do contato
  - Foto de perfil do contato
  - Atualizações de perfil

**Impacto:**
- Como o evento não é processado, as informações de foto de perfil nunca chegam ao backend
- O backend não recebe notificações sobre atualizações de perfil

---

### 2. Backend Sem Foto de Perfil

**Logs do Backend:**
```json
{
  "urlPicture": "https://v3.nowai.com.br/nopicture.png",
  "profilePicUrl": "https://v3.nowai.com.br/nopicture.png",
  "pictureUpdated": true,
  "lastProfilePictureAttempt": null
}
```

**Observações:**
- Todos os contatos têm `urlPicture` e `profilePicUrl` como "nopicture.png"
- O campo `pictureUpdated` está como `true`, mas a foto nunca foi atualizada
- O campo `lastProfilePictureAttempt` está como `null` - **nenhuma tentativa de buscar a foto foi feita**

**Problema:**
- O backend não está tentando buscar a foto de perfil
- Não há logs de tentativas de download/fetch de foto de perfil
- Não há chamadas para endpoints de foto de perfil

---

### 3. Eventos Processados vs Não Processados

**Eventos Processados (Funcionando):**
- ✅ `*events.Message` - Mensagens sendo processadas
- ✅ `*events.QR` - QR codes sendo processados
- ✅ `*events.Connected` - Conexão sendo processada

**Eventos NÃO Processados (Problema):**
- ❌ `*events.PushName` - **NÃO processado** (contém foto de perfil)
- ❌ `*events.Receipt` - Não processado (mas não crítico)
- ❌ `*events.OfflineSyncCompleted` - Não processado
- ❌ `*events.HistorySync` - Não processado
- ❌ `*events.UndecryptableMessage` - Não processado
- ❌ `*events.AppStateSyncComplete` - Não processado

---

## 🎯 Causa Raiz

### Problema Principal:
**O evento `*events.PushName` não está sendo processado pelo whatsmeow-service**

### Por que isso é crítico:
1. O evento `PushName` é enviado pelo WhatsApp quando:
   - Um contato atualiza seu nome
   - Um contato atualiza sua foto de perfil
   - Informações de perfil são sincronizadas

2. Sem processar esse evento:
   - O whatsmeow-service não extrai a informação da foto
   - O backend nunca recebe a notificação de atualização
   - A foto nunca é baixada/atualizada

3. Não há fallback:
   - Não há endpoint para buscar foto de perfil manualmente
   - Não há tentativa automática de buscar foto quando uma mensagem é recebida
   - O backend não está fazendo polling para atualizar fotos

---

## 📊 Evidências

### 1. Evento Recebido mas Não Processado:
```
whatsmeow-service | [WhatsMeow] ⚠️ Evento desconhecido recebido para WhatsApp ID 3: *events.PushName
```

### 2. Contatos Sem Foto:
```json
"urlPicture": "https://v3.nowai.com.br/nopicture.png"
"profilePicUrl": "https://v3.nowai.com.br/nopicture.png"
"lastProfilePictureAttempt": null  // ← Nenhuma tentativa foi feita
```

### 3. Nenhuma Tentativa de Buscar Foto:
- ❌ Nenhum log de "getProfilePicture"
- ❌ Nenhum log de "fetch profile"
- ❌ Nenhum log de "download picture"
- ❌ Nenhum endpoint chamado para buscar foto

---

## 🔧 Soluções Necessárias

### Solução 1: Processar Evento PushName (CRÍTICO)

**O que fazer:**
1. Implementar handler para o evento `*events.PushName` no whatsmeow-service
2. Extrair informações de foto de perfil do evento
3. Enviar evento para o backend com informações da foto
4. Backend processar o evento e atualizar a foto do contato

**Prioridade:** 🔴 **ALTA** - Sem isso, as fotos nunca serão carregadas

---

### Solução 2: Endpoint para Buscar Foto Manualmente (COMPLEMENTAR)

**O que fazer:**
1. Criar endpoint no whatsmeow-service: `GET /api/v1/sessions/{id}/contact-picture?jid={jid}`
2. Backend chamar esse endpoint quando:
   - Receber uma mensagem de um contato novo
   - Detectar que `lastProfilePictureAttempt` é null
   - Periódicamente para atualizar fotos

**Prioridade:** 🟡 **MÉDIA** - Complementa a solução 1

---

### Solução 3: Buscar Foto Automaticamente (MELHORIA)

**O que fazer:**
1. Quando o backend recebe uma mensagem de um contato:
   - Verificar se `lastProfilePictureAttempt` é null ou muito antigo
   - Se sim, fazer requisição para buscar a foto
   - Atualizar o contato com a foto

**Prioridade:** 🟢 **BAIXA** - Melhoria futura

---

## 📝 Checklist de Correção

### Para Corrigir o Problema:

- [ ] **1. Implementar handler para evento PushName no whatsmeow-service**
  - [ ] Extrair informações de foto do evento
  - [ ] Enviar evento para o backend via WebSocket/HTTP
  - [ ] Testar recebimento do evento

- [ ] **2. Backend processar evento de atualização de foto**
  - [ ] Receber evento do whatsmeow-service
  - [ ] Fazer download da foto
  - [ ] Atualizar contato no banco de dados
  - [ ] Testar atualização

- [ ] **3. Criar endpoint para buscar foto manualmente (opcional)**
  - [ ] Endpoint no whatsmeow-service
  - [ ] Backend chamar endpoint quando necessário
  - [ ] Testar busca manual

- [ ] **4. Testes**
  - [ ] Testar recebimento de evento PushName
  - [ ] Testar atualização de foto de contato
  - [ ] Testar busca manual de foto
  - [ ] Verificar se foto aparece no frontend

---

## 🎯 Impacto

### Impacto Atual:
- ❌ **Usuários não veem fotos de perfil dos contatos**
- ❌ **Experiência do usuário prejudicada**
- ❌ **Sistema não está sincronizando informações de perfil**

### Impacto Após Correção:
- ✅ Fotos de perfil serão carregadas automaticamente
- ✅ Atualizações de perfil serão sincronizadas
- ✅ Melhor experiência do usuário

---

## 🔍 Como Verificar se Está Funcionando

### Logs Esperados (Após Correção):

**WhatsMeow Service:**
```
[WhatsMeow] 📸 Evento PushName recebido para WhatsApp ID 3
[WhatsMeow] 📷 Foto de perfil detectada para contato: 557592314744@s.whatsapp.net
[WhatsMeow] 📤 Enviando evento de atualização de foto para backend
```

**Backend:**
```
[INFO] Recebido evento de atualização de foto de perfil
[INFO] Fazendo download da foto de perfil para contato: 557592314744
[INFO] Foto de perfil atualizada com sucesso
```

**Banco de Dados:**
```json
{
  "urlPicture": "https://v3.nowai.com.br/uploads/contact-1-profile.jpg",
  "profilePicUrl": "https://v3.nowai.com.br/uploads/contact-1-profile.jpg",
  "pictureUpdated": true,
  "lastProfilePictureAttempt": "2025-11-26T18:05:00.000Z"
}
```

---

## 📊 Resumo

| Item | Status | Observação |
|------|--------|------------|
| Evento PushName recebido | ✅ Sim | Mas não processado |
| Evento PushName processado | ❌ Não | **PROBLEMA** |
| Foto sendo baixada | ❌ Não | Nenhuma tentativa |
| Contatos com foto | ❌ Não | Todos com nopicture.png |
| Endpoint para buscar foto | ❌ Não | Não existe |

---

## 🎯 Conclusão

**Problema Identificado:** ✅  
**Causa Raiz Encontrada:** ✅  
**Solução Definida:** ✅  

O problema é que o evento `*events.PushName` não está sendo processado pelo whatsmeow-service. Este evento contém informações sobre a foto de perfil do contato, mas como não é processado, essas informações nunca chegam ao backend e a foto nunca é atualizada.

**Ação Necessária:** Implementar handler para o evento PushName no whatsmeow-service e fazer o backend processar e atualizar a foto do contato.

---

**Análise realizada em:** 26/11/2025 18:05

