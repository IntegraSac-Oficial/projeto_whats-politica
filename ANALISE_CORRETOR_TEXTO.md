# 📝 ANÁLISE: CORRETOR DE TEXTO VIA IA

## 📋 RESUMO EXECUTIVO

O sistema antigo possui uma funcionalidade de **Correção de Texto via IA** que utiliza modelos de linguagem (OpenAI, Groq, Gemini) para corrigir erros gramaticais e de digitação em mensagens antes de enviá-las. Esta funcionalidade é **muito semelhante** à transcrição de áudio, utilizando a mesma arquitetura e padrões.

---

## 🔍 FUNCIONALIDADE ATUAL (Sistema Antigo)

### **Como Funciona:**
1. **Botão no Input de Mensagem**: Aparece um ícone de "Spellcheck" ao lado do botão de enviar
2. **Ao Clicar**: O texto digitado é enviado para a API de correção
3. **Correção**: Um modelo de IA corrige o texto mantendo o idioma e estrutura
4. **Substituição**: O texto corrigido substitui o texto original no campo de input

### **Onde Aparece:**
- **Frontend**: Componente `MessageInput`
- **Backend**: Controller `TextCorrectorController`
- **Configurações**: Componente `AiTextCorrector` nas Settings

---

## 🏗️ ARQUITETURA ATUAL

### **Backend (Sistema Antigo):**

#### 1. **Estrutura de Serviços:**
```
TextCorrectionServices/
├── BaseTextCorrector.ts          # Classe abstrata base
├── TextCorrectorFactory.ts        # Factory pattern (igual à transcrição)
├── ValidateTextCorrectorOnCompanyPlanService.ts
├── openai/
│   └── OpenAiTextCorrector.ts
├── groq/
│   └── GroqTextCorrector.ts
└── gemini/
    └── GeminiTextCorrector.ts
```

#### 2. **Controller:**
- `TextCorrectorController.ts`
  - Endpoint: `POST /text-corrector`
  - Recebe: `{ text: string }`
  - Retorna: `{ text: string }` (texto corrigido)

#### 3. **Models Suportados:**
- **OpenAI**: `gpt-4o-mini`, `gpt-4o`, `gpt-3.5-turbo`
- **Groq**: `llama-3.3-70b-versatile`, `llama3-70b-8192`, `gemma2-9b-it`
- **Gemini**: `gemini-2.0-flash`, `gemini-2.0-flash-lite`, `gemini-2.0-pro-exp-02-05`, `gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-1.5-flash-8b`

#### 4. **Database:**
- **Plans**: `useTextCorrector` (boolean)
- **CompaniesSettings**:
  - `useTextCorrector` (string: "enabled"/"disabled")
  - `textCorrectorModel` (string)
  - `textCorrectorOpenAiApiKey` (TEXT, criptografado)
  - `textCorrectorGroqApiKey` (TEXT, criptografado)
  - `textCorrectorGeminiApiKey` (TEXT, criptografado)

### **Frontend (Sistema Antigo):**

#### 1. **Hook:**
- `useTextCorrector/index.ts`
  - Função: `correct(text: string)`
  - Estado: `isLoading`

#### 2. **Componente MessageInput:**
- Botão aparece apenas quando:
  - `textCorrectorEnabledOnCompany === true`
  - `textCorrectorEnabledOnPlan === true`
  - Há texto no input (`inputMessage`)
- Função: `handleCorrectText()` que chama o hook e substitui o texto

#### 3. **Configurações:**
- Componente: `AiTextCorrector/index.tsx`
- Similar ao `AiTranscriber`, mas mais simples (apenas 1 modelo, não separado por tipo de ticket)
- Inclui:
  - Campos para API Keys (OpenAI, Groq, Gemini)
  - Dropdown para selecionar modelo

---

## 🔄 COMPARAÇÃO COM TRANSCRIÇÃO

### **Semelhanças:**
1. ✅ **Arquitetura idêntica**: Factory Pattern, Base Class, Providers separados
2. ✅ **Mesmos Providers**: OpenAI, Groq, Gemini
3. ✅ **Mesmo padrão de API Keys**: Campos separados e criptografados
4. ✅ **Mesmo padrão de validação**: Validação no plano + configuração da empresa
5. ✅ **Mesmo padrão de Controller**: Validação → Decrypt → Factory → Execute
6. ✅ **Mesmo padrão de Criptografia**: Usa `CryptoService`

### **Diferenças:**
1. ❌ **Modelos diferentes**: Correção usa modelos de chat (GPT, Llama), transcrição usa Whisper
2. ❌ **Input diferente**: Correção recebe texto, transcrição recebe áudio
3. ❌ **Prompt diferente**: Correção usa prompt específico de correção gramatical
4. ❌ **Output diferente**: Correção retorna texto, transcrição retorna transcrição
5. ❌ **Configuração mais simples**: Correção não tem separação por tipo de ticket (normal/grupo)
6. ❌ **Uso diferente**: Correção é manual (botão), transcrição pode ser automática ou manual

---

## 🎯 IMPLEMENTAÇÃO NO SISTEMA NOVO

### **Dificuldade: BAIXA-MÉDIA** ⭐⭐⭐

**Por que BAIXA?**
- ✅ Arquitetura já existe (transcrição como base)
- ✅ Padrões já estabelecidos
- ✅ Infraestrutura pronta (criptografia, validação, factory)

**Por que MÉDIA?**
- ⚠️ Precisa criar toda a estrutura de serviços
- ⚠️ Precisa criar migrations
- ⚠️ Precisa integrar no MessageInput (verificar estrutura atual)
- ⚠️ Precisa criar configurações no frontend

---

## 📦 COMPONENTES NECESSÁRIOS

### **Backend:**

#### 1. **Migrations (3 arquivos):**
- [ ] Adicionar `useTextCorrector` ao `Plans`
- [ ] Adicionar colunas ao `CompaniesSettings`:
  - `useTextCorrector` (string)
  - `textCorrectorModel` (string)
  - `textCorrectorOpenAiApiKey` (TEXT)
  - `textCorrectorGroqApiKey` (TEXT)
  - `textCorrectorGeminiApiKey` (TEXT)

#### 2. **Services (9 arquivos):**
- [ ] `BaseTextCorrector.ts` - Classe abstrata base
- [ ] `TextCorrectorFactory.ts` - Factory pattern
- [ ] `ValidateTextCorrectorOnCompanyPlanService.ts` - Validação de plano
- [ ] `openai/OpenAiTextCorrector.ts` - Implementação OpenAI
- [ ] `groq/GroqTextCorrector.ts` - Implementação Groq
- [ ] `gemini/GeminiTextCorrector.ts` - Implementação Gemini
- [ ] Atualizar `IsSensitiveCompanySetting.ts` - Adicionar campos sensíveis
- [ ] Atualizar `UpdateCompanySettingService.ts` - Permitir novos campos
- [ ] Atualizar `DecryptSensitiveSettingsOnCompanySettingsService.ts` - Descriptografar

#### 3. **Controllers:**
- [ ] `TextCorrectorController.ts` - Controller principal
- [ ] `textCorrectorRoutes.ts` - Rotas (`POST /text-corrector`)

#### 4. **Models:**
- [ ] Atualizar `Plan.ts` - Adicionar `useTextCorrector: boolean`
- [ ] Atualizar `CompaniesSettings.ts` - Adicionar campos do corretor

#### 5. **Services de Planos:**
- [ ] Atualizar `CreatePlanService.ts`
- [ ] Atualizar `UpdatePlanService.ts`
- [ ] Atualizar `ShowPlanService.ts` - Incluir campo nas queries
- [ ] Atualizar `ShowPlanCompanyService.ts` - Incluir campo nas queries

#### 6. **Controllers de Planos:**
- [ ] Atualizar `PlanController.ts` - Aceitar `useTextCorrector` no create/update

### **Frontend:**

#### 1. **Hook:**
- [ ] `useTextCorrector/index.js` - Hook para chamar API

#### 2. **Componente MessageInput:**
- [ ] Adicionar estado para verificar permissões
- [ ] Adicionar botão de correção
- [ ] Adicionar função `handleCorrectText`
- [ ] Verificar estrutura atual do componente

#### 3. **Configurações:**
- [ ] Criar `AiTextCorrector/index.js` - Componente de configuração
- [ ] Criar `AiTextCorrectorModal/index.js` - Modal (seguindo padrão da transcrição)
- [ ] Atualizar `Settings/Options.js`:
  - Adicionar OptionCard para "Correção de Texto via IA"
  - Adicionar botão "Configurar" quando habilitado
  - Integrar modal

#### 4. **Hooks:**
- [ ] Verificar/atualizar `usePlans` para incluir `useTextCorrector`
- [ ] Verificar `useCompanySettings` (já deve suportar)

#### 5. **Traduções:**
- [ ] Adicionar traduções em `pt.js`, `en.js`, etc.

---

## 🔑 PROMPT UTILIZADO

O sistema antigo usa um prompt específico para correção:

```typescript
createPrompt(text: string): string {
  return `
Corrija o texto dentro das tags <texto></texto>.
Mantenha o mesmo idioma.
Não altere a estrutura do texto, apenas corrija os erros gramaticais e de digitação.
Não adicione qualquer comentário adicional como "Este é o texto corrigido" ou "Este é o texto original" ou "<texto></texto>", você deve responder SOMENTE o texto corrigido.

<texto>${text}</texto>
`.trim();
}
```

**Observação**: Este prompt é muito específico e pode precisar de ajustes dependendo do modelo usado.

---

## ⚠️ PONTOS DE ATENÇÃO

### **1. Diferenças de API:**
- **OpenAI**: Usa `/chat/completions` (diferente da transcrição que usa Whisper)
- **Groq**: Usa `/chat/completions` (igual OpenAI)
- **Gemini**: Usa `/models/{model}:generateContent` (igual transcrição)

### **2. Validação de Modelos:**
- Cada provider tem modelos diferentes dos da transcrição
- Precisa validar corretamente no Factory

### **3. Estrutura do MessageInput:**
- Precisa verificar a estrutura atual do sistema novo
- Pode ter diferenças na forma de renderizar botões
- Verificar onde inserir o botão de correção

### **4. Estado de Loading:**
- Durante a correção, o botão deve estar desabilitado
- Mostrar feedback visual (spinner ou similar)

### **5. Tratamento de Erros:**
- Se a correção falhar, não deve quebrar o fluxo
- Mostrar mensagem de erro apropriada

---

## 📊 ESTIMATIVA DE TEMPO

### **Backend:**
- Migrations: **30 minutos**
- Services (base, factory, validators): **2 horas**
- Implementações (OpenAI, Groq, Gemini): **3 horas**
- Controller e Routes: **30 minutos**
- Atualizações em Models e Services existentes: **1 hora**
- **Total Backend: ~7 horas**

### **Frontend:**
- Hook: **30 minutos**
- Componente de Configuração: **2 horas**
- Modal (seguindo padrão): **1 hora**
- Integração no MessageInput: **2 horas**
- Integração em Settings: **1 hora**
- Traduções: **30 minutos**
- **Total Frontend: ~7 horas**

### **Testes e Ajustes:**
- Testes de integração: **2 horas**
- Ajustes e correções: **1 hora**

### **TOTAL GERAL: ~17 horas** (aproximadamente 2-3 dias de trabalho)

---

## ✅ CHECKLIST DE IMPLEMENTAÇÃO

### **Backend:**
- [ ] Criar migrations
- [ ] Criar BaseTextCorrector
- [ ] Criar TextCorrectorFactory
- [ ] Criar ValidateTextCorrectorOnCompanyPlanService
- [ ] Criar OpenAiTextCorrector
- [ ] Criar GroqTextCorrector
- [ ] Criar GeminiTextCorrector
- [ ] Criar TextCorrectorController
- [ ] Criar textCorrectorRoutes
- [ ] Atualizar Models (Plan, CompaniesSettings)
- [ ] Atualizar Services (Plan, CompaniesSettings)
- [ ] Atualizar Controllers (Plan)
- [ ] Atualizar IsSensitiveCompanySetting
- [ ] Testar endpoints

### **Frontend:**
- [ ] Criar useTextCorrector hook
- [ ] Criar AiTextCorrector component
- [ ] Criar AiTextCorrectorModal component
- [ ] Integrar em Settings/Options.js
- [ ] Integrar no MessageInput
- [ ] Adicionar traduções
- [ ] Testar fluxo completo

---

## 🎨 INTERFACE DO USUÁRIO

### **Onde Aparece:**
1. **Settings**: OptionCard "✏️ Correção de Texto via IA" (similar à transcrição)
2. **MessageInput**: Botão de "Corrigir Texto" (ícone Spellcheck) ao lado do botão de enviar

### **Comportamento:**
- Botão aparece apenas quando:
  - Plano permite correção
  - Empresa tem correção habilitada
  - Há texto no input de mensagem
- Ao clicar: Envia texto → Recebe texto corrigido → Substitui no input

---

## 📝 NOTAS FINAIS

### **Vantagens de Implementar:**
1. ✅ Melhora a qualidade das mensagens enviadas
2. ✅ Reduz erros gramaticais
3. ✅ Profissionaliza a comunicação
4. ✅ Utiliza infraestrutura já existente
5. ✅ Padrão consistente com transcrição

### **Desafios:**
1. ⚠️ Precisa garantir que o prompt funcione bem com todos os modelos
2. ⚠️ Pode haver latência dependendo do modelo escolhido
3. ⚠️ Custo de API pode ser relevante se usado frequentemente
4. ⚠️ Pode corrigir de forma indesejada em alguns contextos

### **Recomendações:**
1. ✅ Seguir exatamente o padrão da transcrição
2. ✅ Manter o mesmo padrão de modal nas configurações
3. ✅ Adicionar feedback visual durante correção
4. ✅ Tratar erros graciosamente
5. ✅ Permitir desfazer correção (se possível)

---

**Análise realizada em:** 2025-01-25  
**Sistema Analisado:** helpchats21-main  
**Sistema Alvo:** helpchatsV2-production  
**Status:** ✅ Pronto para implementação

