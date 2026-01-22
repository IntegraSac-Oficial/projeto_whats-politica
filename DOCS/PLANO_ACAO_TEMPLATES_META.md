# 📋 PLANO DE AÇÃO - TEMPLATES META API

**Data:** 21 de Janeiro de 2025  
**Status:** 🟡 Em Andamento  
**Prioridade:** ALTA

---

## 🎯 SITUAÇÃO ATUAL

### ✅ O que já temos:
1. **Backend:**
   - ✅ Listar templates da Meta API
   - ✅ Deletar templates
   - ✅ Criar templates (endpoint existe)
   - ✅ Método `sendTemplateMessage()` no serviço
   - ✅ Método `needsTemplate()` para verificar janela de 24h

2. **Frontend:**
   - ✅ Aba "Templates Meta" no modal WhatsApp
   - ✅ Botão "Carregar Templates"
   - ✅ Lista de templates com informações
   - ✅ Botão deletar template

### ❌ O que falta:
1. **Usar Templates:**
   - ❌ Integração no envio de mensagens (quando detectar necessidade)
   - ❌ Seleção de template quando necessário
   - ❌ UI para escolher template ao enviar

2. **Criar Templates:**
   - ❌ Formulário no frontend para criar templates
   - ❌ Validação de componentes
   - ❌ Preview do template

---

## 🚀 PLANO DE IMPLEMENTAÇÃO

### **FASE 1: USAR TEMPLATES (PRIORIDADE ALTA)** ⚡

**Objetivo:** Quando o sistema detectar que precisa de template (fora de 24h), usar automaticamente ou permitir seleção.

#### Task 1.1: Integrar detecção de template no envio
**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts`

**O que fazer:**
- Quando `needsTemplate()` retornar `true`, em vez de bloquear, tentar usar um template padrão ou lançar erro específico
- Criar endpoint para enviar mensagem com template específico

**Código sugerido:**
```typescript
// Após verificação de consentimento
if (useProvider && whatsapp?.provider === "meta") {
  const MetaTemplateService = (await import("../MetaAPIServices/MetaTemplateService")).default;
  const needsTemplate = await MetaTemplateService.needsTemplate(
    whatsapp.id,
    contactNumber.number
  );

  if (needsTemplate) {
    // Opção A: Usar template padrão automaticamente
    const defaultTemplate = await WhatsappTemplate.findOne({
      where: { 
        whatsappId: whatsapp.id,
        status: "APPROVED",
        category: "UTILITY"
      },
      order: [["createdAt", "DESC"]]
    });

    if (defaultTemplate) {
      await MetaTemplateService.sendTemplateMessage(
        whatsapp.id,
        number,
        defaultTemplate.name,
        defaultTemplate.language
      );
      return; // Mensagem enviada via template
    }

    // Opção B: Lançar erro específico para frontend escolher template
    throw new AppError("TEMPLATE_REQUIRED", 400);
  }
}
```

#### Task 1.2: Criar endpoint para enviar com template
**Arquivo:** `backend/src/controllers/MessageController.ts` ou novo controller

**Endpoint:**
```
POST /messages/:ticketId/send-template
Body: {
  templateName: string,
  language?: string,
  components?: any[]
}
```

#### Task 1.3: Frontend - Seleção de template ao enviar
**Arquivo:** `frontend/src/components/Ticket/index.js` (ou onde está o input de mensagem)

**O que fazer:**
- Quando detectar erro `TEMPLATE_REQUIRED`, mostrar modal de seleção de template
- Listar templates aprovados
- Permitir escolher e enviar

---

### **FASE 2: CRIAR TEMPLATES (PRIORIDADE MÉDIA)** 📝

**Objetivo:** Permitir criar templates diretamente no sistema.

#### Task 2.1: Frontend - Formulário de criação
**Arquivo:** `frontend/src/components/WhatsAppModal/index.js` (na aba Templates)

**Componentes necessários:**
1. **Botão "Criar Template"**
2. **Modal/Formulário com:**
   - Nome do template (obrigatório)
   - Idioma (select: pt_BR, en_US, etc.)
   - Categoria (select: UTILITY, MARKETING, AUTHENTICATION)
   - Componentes:
     - Header (opcional): Texto, Imagem, Vídeo, Documento
     - Body (obrigatório): Texto com variáveis {{1}}, {{2}}
     - Footer (opcional): Texto
     - Buttons (opcional): Até 3 botões (URL ou Quick Reply)

**Estrutura de exemplo:**
```javascript
{
  name: "hello_world",
  language: "pt_BR",
  category: "UTILITY",
  components: [
    {
      type: "HEADER",
      format: "TEXT",
      text: "Olá {{1}}!"
    },
    {
      type: "BODY",
      text: "Bem-vindo ao nosso sistema. Seu código é {{1}}."
    },
    {
      type: "FOOTER",
      text: "Obrigado por usar nosso serviço"
    },
    {
      type: "BUTTONS",
      buttons: [
        {
          type: "QUICK_REPLY",
          text: "Confirmar"
        }
      ]
    }
  ]
}
```

#### Task 2.2: Validação no backend
**Arquivo:** `backend/src/controllers/WhatsAppController.ts`

**Validações:**
- Nome único na WABA
- Body obrigatório
- Máximo 3 botões
- Variáveis no formato {{1}}, {{2}}, etc.
- Categoria válida

#### Task 2.3: Preview do template
**Frontend:** Mostrar como o template ficará antes de criar

---

### **FASE 3: MELHORIAS (PRIORIDADE BAIXA)** ✨

1. **Atualizar status de templates** (PENDING → APPROVED)
2. **Histórico de templates** (quais foram usados)
3. **Templates favoritos** (marcar como preferidos)
4. **Estatísticas de uso** (quantas vezes cada template foi usado)

---

## 🎯 RECOMENDAÇÃO: COMEÇAR PELA FASE 1

**Por quê?**
- É a funcionalidade mais crítica (permitir enviar mensagens)
- Já temos a detecção de necessidade de template
- Falta apenas a integração no fluxo de envio

**Ordem sugerida:**
1. ✅ **Task 1.1** - Integrar detecção (2-3 horas)
2. ✅ **Task 1.2** - Endpoint enviar template (1 hora)
3. ✅ **Task 1.3** - UI seleção template (3-4 horas)
4. ⏳ **Task 2.1** - Formulário criar (4-6 horas)
5. ⏳ **Task 2.2** - Validações (2 horas)

---

## 📚 REFERÊNCIAS ÚTEIS

### Documentação Meta:
- [Templates Guide](https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates)
- [Template Components](https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates/components)
- [Template Categories](https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates/categories)

### Exemplo de Template Simples:
```json
{
  "name": "hello_world",
  "language": "pt_BR",
  "category": "UTILITY",
  "components": [
    {
      "type": "BODY",
      "text": "Olá! Bem-vindo ao nosso sistema."
    }
  ]
}
```

### Exemplo com Variáveis:
```json
{
  "name": "order_confirmation",
  "language": "pt_BR",
  "category": "UTILITY",
  "components": [
    {
      "type": "BODY",
      "text": "Olá {{1}}, seu pedido #{{2}} foi confirmado!"
    }
  ]
}
```

---

## ⚠️ IMPORTANTE

1. **Templates precisam ser aprovados pela Meta** (pode levar horas/dias)
2. **Templates MARKETING** têm regras mais restritivas
3. **Templates UTILITY** são mais fáceis de aprovar
4. **Não é possível editar templates** após criação (apenas deletar e criar novo)

---

**Próximo passo:** Implementar Task 1.1 (Integração de detecção de template)

