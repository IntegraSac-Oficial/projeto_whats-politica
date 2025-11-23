# Análise Frontend: Implementação Meta Business API no HelpChatsV2

## Data da Análise
12 de Novembro de 2025

---

## 1. VISÃO GERAL DO FRONTEND

O frontend do HelpChatsV2 é construído em **React.js** com **Material-UI**, seguindo uma arquitetura moderna baseada em:

- **Context API** para gerenciamento de estado global
- **Socket.IO Client** para comunicação em tempo real
- **React Hooks** customizados para lógica reutilizável
- **Axios** para requisições HTTP
- **Formik + Yup** para formulários e validação

---

## 2. ESTRUTURA DE COMPONENTES RELEVANTES

### 2.1 Página de Conexões

**Arquivo:** `frontend/src/pages/Connections/index.js`

**Funcionalidades Atuais:**
- ✅ Listagem de conexões WhatsApp, Facebook e Instagram
- ✅ Cards visuais com status de conexão (CONNECTED, DISCONNECTED, OPENING, qrcode)
- ✅ Botões de ação: Editar, Conectar, Desconectar, Deletar, Ver QR Code
- ✅ Indicador de importação de mensagens em progresso
- ✅ Login social para Facebook/Instagram
- ✅ Filtros e organização em grid responsivo

**Componentes Utilizados:**
```javascript
- WhatsAppModal (modal de criação/edição)
- QrcodeModal (exibição de QR Code)
- ConfirmationModal (confirmações de ações)
- ConnectionIcon (ícones de canal)
- FacebookLoginWrapper (login social)
```

**Socket Listeners:**
```javascript
socket.on(`importMessages-${companyId}`, handleImportMessages);
socket.on(`whatsapp-status-${companyId}`, handleStatusChange);
```

---

## 3. MODAL DE CRIAÇÃO/EDIÇÃO DE CONEXÃO

### 3.1 WhatsAppModal - Estrutura Atual

**Arquivo:** `frontend/src/components/WhatsAppModal/index.js`

**Abas (Tabs) Existentes:**
1. **General** - Configurações básicas
2. **Integrations** - Integrações (Dialogflow, N8N, Typebot, Webhook)
3. **Messages** - Mensagens automáticas
4. **Chatbot** - Configuração de chatbot
5. **FlowBuilder** - Fluxos de conversação
6. **Assessments** - Avaliações NPS
7. **Schedules** - Horários de atendimento

**Campos Principais (Aba General):**
```javascript
- name: string (nome da conexão)
- isDefault: boolean (conexão padrão)
- allowGroup: boolean (permitir grupos)
- groupAsTicket: enum (disabled/enabled)
- token: string (token de API)
- queueIds: array (filas associadas)
- greetingMediaAttachment: file (mídia de saudação)
```

**Campos de Importação:**
```javascript
- enableImportMessage: boolean
- importOldMessages: datetime
- importRecentMessages: datetime
- importOldMessagesGroups: boolean
- closedTicketsPostImported: boolean
- queueIdImportMessages: number
```

---

## 4. MODAL DE QR CODE

**Arquivo:** `frontend/src/components/QrcodeModal/index.js`

**Funcionalidades:**
- ✅ Exibição de QR Code gerado pelo backend
- ✅ Instruções passo-a-passo para escanear
- ✅ Atualização em tempo real via Socket.IO
- ✅ Fechamento automático quando conectado

**Socket Listener:**
```javascript
socket.on(`company-${companyId}-whatsappSession`, (data) => {
  if (data.action === "update" && data.session.id === whatsAppId) {
    setQrCode(data.session.qrcode);
  }
  if (data.action === "update" && data.session.qrcode === "") {
    onClose(); // Fecha modal quando conectado
  }
});
```

---

## 5. SISTEMA DE CHAT E MENSAGENS

### 5.1 Componente de Lista de Mensagens

**Arquivo:** `frontend/src/components/MessagesList/index.js`

**Funcionalidades:**
- ✅ Renderização de mensagens (texto, imagem, vídeo, áudio, documento, localização)
- ✅ Indicadores de status (enviado, entregue, lido)
- ✅ Reações a mensagens
- ✅ Mensagens citadas (reply)
- ✅ Mensagens privadas (notas internas)
- ✅ Mensagens do sistema
- ✅ Separadores de data
- ✅ Scroll infinito

**Tipos de Mensagem Suportados:**
```javascript
- text (texto simples)
- image (imagem)
- video (vídeo)
- audio (áudio)
- document (documento)
- location (localização)
- vcard (contato)
- structured (botões, listas - Meta API)
```

### 5.2 Contextos de Mensagem

**Contextos React:**
```javascript
- ReplyMessageContext (responder mensagem)
- ForwardMessageContext (encaminhar mensagem)
- EditMessageContext (editar mensagem)
```

---

## 6. COMUNICAÇÃO EM TEMPO REAL

### 6.1 Socket.IO Client

**Arquivo:** `frontend/src/services/socket.js`

**Eventos Principais:**
```javascript
// Status de conexão WhatsApp
socket.on(`whatsapp-status-${companyId}`, (data) => {
  // Atualiza status: CONNECTED, DISCONNECTED, OPENING, qrcode
});

// Importação de mensagens
socket.on(`importMessages-${companyId}`, (data) => {
  // Atualiza progresso de importação
});

// Sessão WhatsApp
socket.on(`company-${companyId}-whatsappSession`, (data) => {
  // Atualiza QR Code e status de sessão
});

// Novas mensagens (inferido)
socket.on(`appMessage-${companyId}`, (data) => {
  // Recebe novas mensagens em tempo real
});

// Atualização de tickets
socket.on(`ticket-${companyId}`, (data) => {
  // Atualiza lista de tickets/conversas
});
```

---

## 7. MUDANÇAS NECESSÁRIAS PARA META API

### 7.1 WhatsAppModal - Nova Aba "Meta API"

**Proposta de Nova Aba:**

```javascript
<Tab label="Meta API" value={"metaapi"} />

<TabPanelContainer value={tab} name={"metaapi"}>
  <Box className={classes.container}>
    
    {/* Seletor de Provider */}
    <FormControl variant="outlined" fullWidth>
      <InputLabel>Provider</InputLabel>
      <Select
        name="provider"
        value={values.provider}
        onChange={handleChange}
      >
        <MenuItem value="baileys">Baileys (QR Code)</MenuItem>
        <MenuItem value="meta">Meta Business API</MenuItem>
      </Select>
    </FormControl>

    {/* Campos Meta API (exibidos apenas se provider === "meta") */}
    {values.provider === "meta" && (
      <>
        <TextField
          label="Phone Number ID"
          name="metaPhoneNumberId"
          value={values.metaPhoneNumberId}
          onChange={handleChange}
          fullWidth
          helperText="ID do número de telefone no Meta Business"
        />

        <TextField
          label="Business Account ID"
          name="metaBusinessAccountId"
          value={values.metaBusinessAccountId}
          onChange={handleChange}
          fullWidth
          helperText="ID da conta business no Meta"
        />

        <TextField
          label="Access Token"
          name="metaAccessToken"
          type="password"
          value={values.metaAccessToken}
          onChange={handleChange}
          fullWidth
          helperText="Token de acesso permanente do Meta"
        />

        <TextField
          label="Webhook Verify Token"
          name="metaWebhookVerifyToken"
          value={values.metaWebhookVerifyToken}
          onChange={handleChange}
          fullWidth
          helperText="Token para verificação de webhook"
          InputProps={{
            endAdornment: (
              <IconButton onClick={handleGenerateVerifyToken}>
                <Autorenew />
              </IconButton>
            )
          }}
        />

        {/* Exibir URL do Webhook */}
        <Paper variant="outlined" style={{ padding: 16 }}>
          <Typography variant="subtitle2">Webhook URL</Typography>
          <Box display="flex" alignItems="center" gap={1}>
            <TextField
              value={`${BACKEND_URL}/api/webhooks/meta/${whatsAppId}`}
              fullWidth
              disabled
              size="small"
            />
            <IconButton onClick={handleCopyWebhookUrl}>
              <FileCopy />
            </IconButton>
          </Box>
          <Typography variant="caption" color="textSecondary">
            Configure esta URL no Meta Business Manager
          </Typography>
        </Paper>

        {/* Botão para testar conexão */}
        <Button
          variant="outlined"
          color="primary"
          onClick={handleTestMetaConnection}
          startIcon={<SettingsIcon />}
        >
          Testar Conexão Meta API
        </Button>
      </>
    )}
  </Box>
</TabPanelContainer>
```

### 7.2 Página de Conexões - Indicadores Visuais

**Modificações no Card de Conexão:**

```javascript
// Adicionar badge de provider
{whatsApp.provider === "meta" && (
  <Chip
    label="Meta API"
    size="small"
    color="primary"
    icon={<CheckCircle />}
    style={{ position: 'absolute', top: 8, right: 8 }}
  />
)}

// Modificar botões de ação baseado no provider
{whatsApp.provider === "baileys" ? (
  // Botões atuais (QR Code, Conectar, etc.)
  <>
    <Button onClick={() => handleOpenQrModal(whatsApp)}>
      <CropFree /> QR Code
    </Button>
    <Button onClick={() => handleStartWhatsAppSession(whatsApp.id)}>
      <PlayArrowIcon /> Conectar
    </Button>
  </>
) : (
  // Botões para Meta API
  <>
    <Button onClick={() => handleEditWhatsApp(whatsApp)}>
      <Edit /> Configurar
    </Button>
    <Button onClick={() => handleTestMetaConnection(whatsApp.id)}>
      <SettingsIcon /> Testar
    </Button>
  </>
)}

// Status específico para Meta API
{whatsApp.provider === "meta" && (
  <Box display="flex" alignItems="center" gap={1}>
    {whatsApp.status === "CONNECTED" ? (
      <>
        <SignalCellular4Bar style={{ color: green[500] }} />
        <Typography variant="caption">Meta API Ativa</Typography>
      </>
    ) : (
      <>
        <SignalCellularConnectedNoInternet0Bar style={{ color: red[500] }} />
        <Typography variant="caption">Configuração Pendente</Typography>
      </>
    )}
  </Box>
)}
```

### 7.3 Gerenciamento de Templates

**Novo Componente: TemplateManagerModal**

```javascript
// frontend/src/components/TemplateManagerModal/index.js

const TemplateManagerModal = ({ open, onClose, whatsAppId }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && whatsAppId) {
      fetchTemplates();
    }
  }, [open, whatsAppId]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/whatsapp/${whatsAppId}/templates`);
      setTemplates(data.templates);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncTemplates = async () => {
    try {
      await api.post(`/whatsapp/${whatsAppId}/templates/sync`);
      toast.success("Templates sincronizados com sucesso!");
      fetchTemplates();
    } catch (err) {
      toastError(err);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Gerenciar Templates
        <IconButton onClick={handleSyncTemplates}>
          <Autorenew />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {loading ? (
          <CircularProgress />
        ) : (
          <List>
            {templates.map((template) => (
              <ListItem key={template.id}>
                <ListItemText
                  primary={template.name}
                  secondary={
                    <>
                      <Chip
                        label={template.status}
                        size="small"
                        color={template.status === "APPROVED" ? "primary" : "default"}
                      />
                      <Typography variant="caption" display="block">
                        {template.language} | {template.category}
                      </Typography>
                    </>
                  }
                />
                <ListItemSecondaryAction>
                  <IconButton onClick={() => handlePreviewTemplate(template)}>
                    <Visibility />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  );
};
```

### 7.4 Envio de Templates no Chat

**Modificação no MessageInput:**

```javascript
// frontend/src/components/MessageInput/index.js

// Adicionar botão de templates (apenas para Meta API)
{whatsApp.provider === "meta" && (
  <IconButton onClick={handleOpenTemplateSelector}>
    <Description />
  </IconButton>
)}

// Modal de seleção de template
<TemplateSelectorModal
  open={templateSelectorOpen}
  onClose={() => setTemplateSelectorOpen(false)}
  whatsAppId={ticketWhatsAppId}
  onSelectTemplate={handleSendTemplate}
/>

// Função de envio
const handleSendTemplate = async (template, variables) => {
  try {
    await api.post(`/messages/${ticketId}/template`, {
      templateName: template.name,
      templateLanguage: template.language,
      variables: variables,
    });
    toast.success("Template enviado!");
  } catch (err) {
    toastError(err);
  }
};
```

---

## 8. FLUXO DE DADOS - MENSAGENS

### 8.1 Recebimento de Mensagens (Atual)

```
1. Backend recebe webhook do WhatsApp
2. Backend processa mensagem
3. Backend salva no banco de dados
4. Backend emite evento Socket.IO
5. Frontend recebe evento via socket
6. Frontend atualiza lista de mensagens
7. Frontend exibe notificação (se necessário)
```

### 8.2 Recebimento de Mensagens (Com Meta API)

```
1. Meta envia webhook para backend
2. Backend valida webhook (verify token)
3. Backend identifica provider (meta)
4. Backend processa mensagem Meta API
5. Backend normaliza formato de mensagem
6. Backend salva no banco de dados
7. Backend emite evento Socket.IO
8. Frontend recebe evento (mesmo fluxo atual)
9. Frontend renderiza mensagem (sem mudanças)
```

**Vantagem:** Frontend não precisa saber qual provider está sendo usado!

---

## 9. COMPONENTES DE MENSAGEM

### 9.1 Tipos de Mensagem Suportados

**Já Implementados:**
- ✅ Texto simples
- ✅ Imagem
- ✅ Vídeo
- ✅ Áudio
- ✅ Documento
- ✅ Localização
- ✅ Contato (vCard)

**Novos para Meta API:**
- 🆕 Botões interativos
- 🆕 Listas de seleção
- 🆕 Templates com variáveis
- 🆕 Mensagens estruturadas

### 9.2 Novo Componente: InteractiveMessage

```javascript
// frontend/src/components/MessagesList/components/InteractiveMessage.js

const InteractiveMessage = ({ message }) => {
  const { interactive } = message;

  if (interactive.type === "button") {
    return (
      <Box>
        <Typography>{interactive.body.text}</Typography>
        <Box display="flex" flexDirection="column" gap={1} mt={1}>
          {interactive.action.buttons.map((button) => (
            <Button
              key={button.id}
              variant="outlined"
              fullWidth
              onClick={() => handleButtonClick(button)}
            >
              {button.reply.title}
            </Button>
          ))}
        </Box>
      </Box>
    );
  }

  if (interactive.type === "list") {
    return (
      <Box>
        <Typography>{interactive.body.text}</Typography>
        <Button
          variant="outlined"
          fullWidth
          onClick={() => handleOpenList(interactive)}
          endIcon={<ExpandMore />}
        >
          {interactive.action.button}
        </Button>
      </Box>
    );
  }

  return null;
};
```

---

## 10. HOOKS CUSTOMIZADOS

### 10.1 useWhatsApps Hook

**Arquivo:** `frontend/src/hooks/useWhatsApps/index.js`

**Funcionalidades:**
- Buscar lista de conexões
- Filtrar por status
- Atualizar conexão
- Deletar conexão

**Modificações Necessárias:**
```javascript
// Adicionar suporte a provider
const fetchWhatsApps = async () => {
  const { data } = await api.get("/whatsapp");
  // data agora inclui campo "provider"
  setWhatsApps(data);
};

// Filtrar por provider
const filterByProvider = (provider) => {
  return whatsApps.filter(wa => wa.provider === provider);
};
```

---

## 11. VALIDAÇÃO DE FORMULÁRIOS

### 11.1 Schema de Validação (Yup)

**Modificações no WhatsAppModal:**

```javascript
const MetaAPISchema = Yup.object().shape({
  provider: Yup.string().required("Provider é obrigatório"),
  
  // Campos condicionais para Meta API
  metaPhoneNumberId: Yup.string().when("provider", {
    is: "meta",
    then: Yup.string().required("Phone Number ID é obrigatório"),
  }),
  
  metaBusinessAccountId: Yup.string().when("provider", {
    is: "meta",
    then: Yup.string().required("Business Account ID é obrigatório"),
  }),
  
  metaAccessToken: Yup.string().when("provider", {
    is: "meta",
    then: Yup.string().required("Access Token é obrigatório"),
  }),
  
  metaWebhookVerifyToken: Yup.string().when("provider", {
    is: "meta",
    then: Yup.string().required("Webhook Verify Token é obrigatório"),
  }),
});
```

---

## 12. NOTIFICAÇÕES E FEEDBACK

### 12.1 Toast Messages

**Novos Toasts para Meta API:**

```javascript
// Sucesso
toast.success("Conexão Meta API configurada com sucesso!");
toast.success("Template enviado com sucesso!");
toast.success("Templates sincronizados!");

// Erro
toast.error("Falha ao conectar com Meta API. Verifique as credenciais.");
toast.error("Template não aprovado pelo Meta.");
toast.error("Webhook não configurado corretamente.");

// Info
toast.info("Sincronizando templates com Meta...");
toast.info("Testando conexão Meta API...");
```

---

## 13. RESPONSIVIDADE E UX

### 13.1 Indicadores Visuais

**Status de Conexão Meta API:**

```javascript
// Verde: Conectado e funcionando
<Chip
  icon={<CheckCircle />}
  label="Meta API Ativa"
  color="primary"
  size="small"
/>

// Amarelo: Configurado mas não testado
<Chip
  icon={<Warning />}
  label="Aguardando Teste"
  style={{ backgroundColor: orange[500], color: 'white' }}
  size="small"
/>

// Vermelho: Erro de configuração
<Chip
  icon={<Error />}
  label="Erro de Configuração"
  color="secondary"
  size="small"
/>
```

### 13.2 Tooltips Informativos

```javascript
<Tooltip title="Meta Business API usa credenciais oficiais do Facebook">
  <InfoIcon fontSize="small" />
</Tooltip>

<Tooltip title="Configure o webhook no Meta Business Manager">
  <HelpIcon fontSize="small" />
</Tooltip>
```

---

## 14. TESTES E VALIDAÇÃO

### 14.1 Fluxo de Teste de Conexão

```javascript
const handleTestMetaConnection = async (whatsAppId) => {
  setTesting(true);
  try {
    const { data } = await api.post(`/whatsapp/${whatsAppId}/test-meta`);
    
    if (data.success) {
      toast.success("Conexão Meta API testada com sucesso!");
      toast.info(`Phone: ${data.phoneNumber}`);
      toast.info(`Status: ${data.status}`);
    } else {
      toast.error("Falha no teste de conexão");
    }
  } catch (err) {
    toastError(err);
  } finally {
    setTesting(false);
  }
};
```

---

## 15. DOCUMENTAÇÃO E AJUDA

### 15.1 Componente de Ajuda Contextual

```javascript
// frontend/src/components/MetaAPIHelp/index.js

const MetaAPIHelp = () => {
  return (
    <Accordion>
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Typography>Como configurar Meta Business API?</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box>
          <Typography variant="h6">Passo 1: Criar Conta Business</Typography>
          <Typography paragraph>
            Acesse business.facebook.com e crie uma conta business...
          </Typography>
          
          <Typography variant="h6">Passo 2: Adicionar Número</Typography>
          <Typography paragraph>
            No Meta Business Manager, adicione um número de telefone...
          </Typography>
          
          <Typography variant="h6">Passo 3: Gerar Token</Typography>
          <Typography paragraph>
            Gere um token de acesso permanente...
          </Typography>
          
          <Button
            variant="outlined"
            href="https://developers.facebook.com/docs/whatsapp"
            target="_blank"
          >
            Ver Documentação Completa
          </Button>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};
```

---

## 16. RESUMO DAS MUDANÇAS NO FRONTEND

### 16.1 Novos Componentes

| Componente | Descrição | Prioridade |
|------------|-----------|------------|
| `TemplateManagerModal` | Gerenciar templates Meta | Alta |
| `TemplateSelectorModal` | Selecionar template para envio | Alta |
| `InteractiveMessage` | Renderizar botões/listas | Média |
| `MetaAPIHelp` | Ajuda contextual | Baixa |
| `MetaAPIConfigTab` | Aba de configuração Meta | Alta |

### 16.2 Componentes Modificados

| Componente | Modificações | Impacto |
|------------|--------------|---------|
| `WhatsAppModal` | Adicionar aba Meta API | Alto |
| `Connections/index.js` | Indicadores de provider | Médio |
| `MessageInput` | Botão de templates | Médio |
| `MessagesList` | Suporte a mensagens interativas | Médio |
| `QrcodeModal` | Ocultar para Meta API | Baixo |

### 16.3 Hooks Modificados

| Hook | Modificações | Impacto |
|------|--------------|---------|
| `useWhatsApps` | Suporte a provider | Baixo |
| `useMessages` | Normalização de formato | Baixo |

---

## 17. ESTIMATIVA DE ESFORÇO - FRONTEND

| Tarefa | Horas | Complexidade |
|--------|-------|--------------|
| Criar aba Meta API no WhatsAppModal | 8h | Média |
| Implementar TemplateManagerModal | 12h | Alta |
| Implementar TemplateSelectorModal | 8h | Média |
| Modificar página Connections | 6h | Baixa |
| Criar componente InteractiveMessage | 10h | Média |
| Adicionar validações Yup | 4h | Baixa |
| Implementar testes de conexão | 6h | Média |
| Criar componente de ajuda | 4h | Baixa |
| Testes e ajustes | 12h | Média |
| **TOTAL FRONTEND** | **70h** | - |

---

## 18. FLUXO DE USUÁRIO - CRIAR CONEXÃO META API

### Passo a Passo:

1. **Usuário clica em "Nova Conexão"**
   - Abre WhatsAppModal

2. **Usuário preenche aba "General"**
   - Nome da conexão
   - Seleciona provider: "Meta Business API"

3. **Usuário acessa aba "Meta API"**
   - Preenche Phone Number ID
   - Preenche Business Account ID
   - Preenche Access Token
   - Gera Webhook Verify Token (botão)
   - Copia Webhook URL (botão)

4. **Usuário configura webhook no Meta**
   - Acessa Meta Business Manager
   - Configura webhook com URL copiada
   - Usa verify token gerado

5. **Usuário testa conexão**
   - Clica em "Testar Conexão"
   - Sistema valida credenciais
   - Exibe resultado do teste

6. **Usuário salva conexão**
   - Clica em "Salvar"
   - Sistema cria conexão no backend
   - Conexão aparece na lista com status "CONNECTED"

---

## 19. FLUXO DE USUÁRIO - ENVIAR TEMPLATE

### Passo a Passo:

1. **Usuário abre conversa**
   - Seleciona ticket/conversa

2. **Usuário clica em botão de templates**
   - Ícone de template no MessageInput
   - Abre TemplateSelectorModal

3. **Sistema lista templates aprovados**
   - Busca templates do backend
   - Exibe apenas templates APPROVED

4. **Usuário seleciona template**
   - Clica no template desejado
   - Sistema exibe preview

5. **Usuário preenche variáveis**
   - Se template tem variáveis {{1}}, {{2}}
   - Sistema exibe campos de input

6. **Usuário envia template**
   - Clica em "Enviar"
   - Sistema envia via Meta API
   - Mensagem aparece no chat

---

## 20. COMPATIBILIDADE RETROATIVA

### 20.1 Garantias

✅ **Conexões Baileys existentes continuam funcionando**
- Nenhuma mudança no fluxo atual
- QR Code continua disponível
- Todas as funcionalidades mantidas

✅ **Interface unificada**
- Mesmo componente de chat
- Mesma lista de mensagens
- Mesmos indicadores de status

✅ **Migração opcional**
- Usuário escolhe quando migrar
- Pode ter ambos os providers simultaneamente
- Sem quebra de funcionalidades

---

## 21. CONCLUSÃO - FRONTEND

### Viabilidade: ✅ **ALTA**

**Pontos Positivos:**
- Arquitetura modular facilita adição de features
- Context API permite gerenciamento de estado limpo
- Socket.IO já implementado para tempo real
- Material-UI oferece componentes prontos
- Formik/Yup facilitam validação

**Desafios:**
- Criar interface intuitiva para configuração Meta API
- Gerenciar templates de forma eficiente
- Manter compatibilidade com Baileys
- Documentar bem as mudanças

**Recomendação:**
Implementar de forma incremental, começando pela aba de configuração Meta API e depois adicionando funcionalidades avançadas (templates, mensagens interativas).

---

**Documento elaborado por:** Kiro AI Assistant  
**Data:** 12 de Novembro de 2025  
**Versão:** 1.0
