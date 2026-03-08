# Plano de Implementação: Notificação Pré-Expiração

## Visão Geral

Implementação incremental do sistema de notificação pré-expiração. A ordem segue: extensão do subscriptionUtils → migration e modelo → componente de banner → integração do banner na página de assinatura → job cron de notificação WhatsApp → registro do cron no server.ts. Cada etapa constrói sobre a anterior, sem código órfão.

## Tarefas

- [x] 1. Estender `subscriptionUtils.js` com estado `pre_expiration`
  - [x] 1.1 Adicionar constante e lógica de pré-expiração em `getSubscriptionState()`
    - Arquivo: `frontend-berry/src/utils/subscriptionUtils.js`
    - Exportar constante `PRE_EXPIRATION_DAYS = 3`
    - Estender `getSubscriptionState(user)` para retornar `{ status: 'pre_expiration', daysRemaining, dueDate }` quando:
      - `companyId !== 1` (não é superadmin)
      - `dueDate` está definido
      - `now <= dueDate` (assinatura não vencida)
      - `dueDate - now <= PRE_EXPIRATION_DAYS` (3 dias ou menos)
    - Manter a prioridade de estados: superadmin/sem dueDate → active, vencido+carência → grace/blocked, pré-expiração → pre_expiration, senão → active
    - _Requisitos: 1.1, 1.2, 1.3, 1.4_

  - [ ]* 1.2 Escrever teste de propriedade para cálculo de pré-expiração
    - **Propriedade 1: Cálculo correto do estado de pré-expiração**
    - Gerar datas aleatórias e verificar que o estado retornado corresponde à diferença de dias
    - Usar `fast-check` com mínimo de 100 iterações
    - **Valida: Requisitos 1.1, 1.2**

  - [ ]* 1.3 Escrever teste de propriedade para superadmin
    - **Propriedade 2: Superadmin sempre ativo**
    - Gerar datas aleatórias com companyId=1 e verificar que o estado é sempre `active`
    - **Valida: Requisitos 1.3**

  - [ ]* 1.4 Escrever teste de propriedade para idempotência
    - **Propriedade 3: Idempotência do cálculo de estado**
    - Gerar estados válidos, calcular duas vezes e verificar equivalência
    - **Valida: Requisitos 1.5**


- [x] 2. Criar migration e atualizar modelo Company
  - [x] 2.1 Criar migration para adicionar `lastPreExpirationNotification`
    - Criar arquivo: `backend/src/database/migrations/20260201000000-add-lastPreExpirationNotification-to-companies.ts`
    - Adicionar coluna `lastPreExpirationNotification` do tipo `DATE`, nullable, default `null` na tabela `Companies`
    - Implementar `up` e `down` corretamente
    - _Requisitos: 4.1_

  - [x] 2.2 Adicionar campo `lastPreExpirationNotification` ao modelo Company
    - Arquivo: `backend/src/models/Company.ts`
    - Adicionar `@Column({ allowNull: true }) lastPreExpirationNotification: Date;`
    - _Requisitos: 4.1_

- [x] 3. Checkpoint — Verificar migration e modelo
  - Garantir que `npm run build` passa no backend, perguntar ao usuário se houver dúvidas.

- [x] 4. Criar componente `PreExpirationBanner.jsx`
  - [x] 4.1 Implementar `PreExpirationBanner.jsx`
    - Criar arquivo: `frontend-berry/src/ui-component/PreExpirationBanner.jsx`
    - Seguir o padrão do `GracePeriodBanner.jsx` existente
    - Usar `useAuth()` para obter dados do usuário
    - Chamar `getSubscriptionState(user)` para determinar visibilidade
    - Renderizar apenas quando `status === 'pre_expiration'`
    - Usar MUI `Alert` com `severity="warning"` (amarelo)
    - Exibir mensagem em português brasileiro informando dias restantes e data de vencimento (DD/MM/YYYY)
    - Incluir botão de ação que navega para `/helpchat/subscription`
    - Não renderizar para estados `active`, `grace` ou `blocked`
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 4.2 Inserir `PreExpirationBanner` na página de Assinatura
    - Arquivo: `frontend-berry/src/views/helpchat/subscription/index.jsx`
    - Importar e inserir `<PreExpirationBanner />` no topo da página de assinatura
    - _Requisitos: 2.1_

  - [ ]* 4.3 Escrever teste de propriedade para visibilidade do banner
    - **Propriedade 4: Visibilidade do banner condicionada ao estado**
    - Gerar estados aleatórios e verificar que o banner renderiza se e somente se status é `pre_expiration`
    - **Valida: Requisitos 2.1, 2.2, 2.3**

- [x] 5. Checkpoint — Verificar banner no frontend
  - Garantir que o banner renderiza corretamente, perguntar ao usuário se houver dúvidas.


- [x] 6. Implementar job cron de notificação WhatsApp pré-expiração
  - [x] 6.1 Criar módulo `PreExpirationNotificationJob.ts`
    - Criar arquivo: `backend/src/jobs/PreExpirationNotificationJob.ts`
    - Implementar função `run()` que:
      - Consulta Companies com `dueDate` exatamente 3 dias à frente da data atual
      - Filtra: exclui `companyId === 1` (superadmin)
      - Para cada company elegível:
        - Verifica `lastPreExpirationNotification` para evitar envio duplicado no mesmo ciclo
        - Busca usuário admin da company (`profile === 'admin'`)
        - Obtém WhatsApp via `GetDefaultWhatsApp(companyId)`
        - Se WhatsApp conectado: envia mensagem via `SendMessage` e atualiza `lastPreExpirationNotification`
        - Se WhatsApp não conectado: registra log warning e continua
      - Captura erros por empresa individualmente (não interrompe o loop)
      - Captura erro geral do job (não derruba o servidor)
    - Mensagem em português brasileiro com nome da empresa e data de vencimento DD/MM/YYYY
    - Enviar apenas texto simples (sem mediaPath)
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4_

  - [ ]* 6.2 Escrever teste de propriedade para filtragem de empresas elegíveis
    - **Propriedade 5: Filtragem correta de empresas elegíveis para notificação**
    - Gerar conjuntos aleatórios de companies com diferentes dueDates, companyIds e lastPreExpirationNotification
    - Verificar que apenas as elegíveis são selecionadas
    - **Valida: Requisitos 3.1, 3.2, 3.3**

  - [ ]* 6.3 Escrever teste de propriedade para resiliência a falhas
    - **Propriedade 6: Resiliência a falhas no envio**
    - Gerar listas de companies onde algumas falham no envio
    - Verificar que todas as demais são processadas
    - **Valida: Requisitos 3.4, 3.5**

  - [ ]* 6.4 Escrever teste de propriedade para idempotência do envio
    - **Propriedade 7: Idempotência do envio de notificação**
    - Executar o job duas vezes e verificar que cada company recebe exatamente uma notificação
    - **Valida: Requisitos 4.1, 4.2**

  - [ ]* 6.5 Escrever teste de propriedade para renovação
    - **Propriedade 8: Renovação permite nova notificação**
    - Gerar companies com lastPreExpirationNotification preenchido e dueDate renovado
    - Verificar elegibilidade para nova notificação
    - **Valida: Requisitos 4.3**

  - [ ]* 6.6 Escrever teste de propriedade para conteúdo da mensagem
    - **Propriedade 9: Conteúdo da mensagem contém campos obrigatórios em texto simples**
    - Gerar nomes de empresa e datas aleatórias
    - Verificar que a mensagem contém nome da empresa, data DD/MM/YYYY e não inclui mediaPath
    - **Valida: Requisitos 5.2, 5.4**

- [x] 7. Registrar cron job no `server.ts`
  - [x] 7.1 Adicionar schedule do `PreExpirationNotificationJob` no `server.ts`
    - Arquivo: `backend/src/server.ts`
    - Importar `PreExpirationNotificationJob` de `./jobs/PreExpirationNotificationJob`
    - Adicionar `cron.schedule("0 9 * * *", async () => { ... })` seguindo o padrão existente
    - Chamar `PreExpirationNotificationJob.run()` dentro do handler
    - Envolver em try/catch com log de erro
    - _Requisitos: 3.1_

- [x] 8. Checkpoint final — Validação completa
  - Garantir que `npm run build` passa no backend, todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude definidas no design
- Backend em TypeScript, frontend em JavaScript (JSX) com Material UI (Berry theme)
- O `moment.js` já está disponível no projeto para cálculos de data
- O padrão de envio WhatsApp segue `GetDefaultWhatsApp` + `SendMessage` já existentes no projeto
