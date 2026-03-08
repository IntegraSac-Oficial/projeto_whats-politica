# Plano de Implementação: Período de Carência de Assinatura

## Visão Geral

Implementação incremental do período de carência de 5 dias no frontend. A ordem segue: função utilitária centralizada → modificação do AuthGuard e contexto de autenticação → componente de banner → aprimoramento da página de assinatura. Cada etapa constrói sobre a anterior, sem código órfão.

## Tarefas

- [x] 1. Criar módulo utilitário `subscriptionUtils.js`
  - [x] 1.1 Implementar `getSubscriptionState()` e `isSuperAdmin()`
    - Criar arquivo `frontend-berry/src/utils/subscriptionUtils.js`
    - Exportar constante `GRACE_PERIOD_DAYS = 5`
    - Implementar `isSuperAdmin(user)`: retorna `true` se `user.companyId === 1` ou `user.company.id === 1`
    - Implementar `getSubscriptionState(user)` com a lógica:
      - Se superadmin ou `user`/`user.company` é null/undefined ou `dueDate` é null → retorna `{ status: 'active', daysRemaining: 0, dueDate: null }`
      - Se `now <= dueDate` → `{ status: 'active', daysRemaining: 0, dueDate: formatado }`
      - Se `now > dueDate` e `now <= dueDate + 5 dias` → `{ status: 'grace', daysRemaining: diasRestantes, dueDate: formatado }`
      - Se `now > dueDate + 5 dias` → `{ status: 'blocked', daysRemaining: 0, dueDate: formatado }`
    - Usar `moment.js` (já presente no projeto) para cálculos de data
    - Formatar `dueDate` no formato `DD/MM/YYYY`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4_

  - [ ]* 1.2 Escrever teste de propriedade para `getSubscriptionState()`
    - **Propriedade 1: Cálculo correto do estado da assinatura**
    - Gerar `dueDate` e `now` aleatórios, verificar que o estado retornado é correto conforme as regras
    - Usar `fast-check` com mínimo de 100 iterações
    - **Valida: Requisitos 1.1, 1.2, 1.3, 1.4**

  - [ ]* 1.3 Escrever testes unitários para `getSubscriptionState()`
    - Testar: assinatura ativa (dueDate no futuro) → `'active'`
    - Testar: superadmin com dueDate expirada → `'active'`
    - Testar: dueDate null → `'active'`
    - Testar: exatamente no dia do vencimento → `'active'`
    - Testar: 1 dia após vencimento → `'grace'` com `daysRemaining: 4`
    - Testar: 5 dias após vencimento → `'grace'` com `daysRemaining: 0`
    - Testar: 6 dias após vencimento → `'blocked'`
    - Testar: user null → `'active'`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Modificar AuthGuard e HelpChatAuthContext para usar período de carência
  - [x] 2.1 Atualizar `AuthGuard.jsx` para usar `getSubscriptionState()`
    - Arquivo: `frontend-berry/src/utils/route-guard/AuthGuard.jsx`
    - Substituir a função `isSubscriptionExpired(user)` pelo uso de `getSubscriptionState(user)` importado de `subscriptionUtils.js`
    - Estado `active` ou `grace`: permitir navegação normal (não redirecionar)
    - Estado `blocked`: redirecionar para `/helpchat/subscription` se a rota não está em `ALLOWED_WHEN_EXPIRED`
    - Remover a função local `isSubscriptionExpired` que não será mais necessária
    - _Requisitos: 2.1, 2.2_

  - [x] 2.2 Atualizar `HelpChatAuthContext.jsx` para usar `getSubscriptionState()`
    - Arquivo: `frontend-berry/src/contexts/HelpChatAuthContext.jsx`
    - Na função `login()`, substituir a verificação `moment().isBefore(dueDate)` por `getSubscriptionState(user)`
    - Estado `active` ou `grace`: `redirectTo: '/helpchat/tickets'`
    - Estado `blocked`: `redirectTo: '/helpchat/subscription'`
    - Importar `getSubscriptionState` de `utils/subscriptionUtils`
    - _Requisitos: 2.3, 6.1, 6.2, 6.3_

  - [ ]* 2.3 Escrever teste de propriedade para lógica de redirecionamento
    - **Propriedade 2: AuthGuard permite ou bloqueia navegação conforme estado**
    - **Propriedade 3: Redirecionamento pós-login respeita carência**
    - **Valida: Requisitos 2.1, 2.2, 2.3, 6.1, 6.2**

- [x] 3. Checkpoint — Verificar lógica de carência no AuthGuard
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 4. Criar componente GracePeriodBanner
  - [x] 4.1 Implementar `GracePeriodBanner.jsx`
    - Criar arquivo `frontend-berry/src/ui-component/GracePeriodBanner.jsx`
    - Usar `useAuth()` hook para obter dados do usuário
    - Chamar `getSubscriptionState(user)` para determinar visibilidade
    - Renderizar apenas quando `status === 'grace'`
    - Usar MUI `Alert` com `severity="warning"` (cor amarela/laranja)
    - Exibir mensagem contendo a data de vencimento (DD/MM/YYYY) e dias restantes de carência
    - Incluir botão "Regularizar agora" que navega para `/helpchat/subscription` usando `useNavigate()`
    - Não renderizar para superadmin, estado `active` ou estado `blocked`
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 4.2 Inserir `GracePeriodBanner` no `MainLayout`
    - Arquivo: `frontend-berry/src/layout/MainLayout/index.jsx`
    - Importar e inserir `<GracePeriodBanner />` entre `<Breadcrumbs />` e `<Outlet />` dentro do Container
    - _Requisitos: 3.1_

  - [ ]* 4.3 Escrever teste de propriedade para visibilidade do banner
    - **Propriedade 4: Banner de carência visível apenas no estado grace**
    - **Propriedade 5: Conteúdo do banner contém data e dias restantes**
    - **Valida: Requisitos 3.1, 3.2, 3.5, 3.6**

- [x] 5. Aprimorar página de assinatura com alertas e botão de pagamento
  - [x] 5.1 Adicionar alerta de expiração na página de assinatura
    - Arquivo: `frontend-berry/src/views/helpchat/subscription/index.jsx`
    - Importar `getSubscriptionState` de `utils/subscriptionUtils`
    - Adicionar no topo da página um `Alert` com `severity="error"` quando `dueDate` está no passado
    - Mensagem: "Sua empresa está com a assinatura vencida desde DD/MM/YYYY. Regularize para continuar usando o sistema."
    - Durante carência (`status === 'grace'`): incluir no alerta a informação de quantos dias restam antes do bloqueio total
    - Durante bloqueio (`status === 'blocked'`): informar que o acesso ao sistema está bloqueado até a regularização
    - Ocultar alerta quando `status === 'active'`
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 5.2 Adicionar botão "Pagar agora" e lógica de seleção de fatura
    - Arquivo: `frontend-berry/src/views/helpchat/subscription/index.jsx`
    - Quando assinatura vencida e existem faturas com status `'pending'` ou `'overdue'`: exibir botão "Pagar agora" dentro do alerta
    - Ao clicar, abrir `PaymentModal` com a fatura pendente/vencida mais recente (por `dueDate`) pré-selecionada
    - Quando assinatura vencida e não existem faturas pendentes/vencidas: exibir mensagem orientando contato com suporte
    - Após pagamento concluído com sucesso, o webhook do backend atualiza `dueDate` e emite evento WebSocket (fluxo já existente)
    - _Requisitos: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 5.3 Escrever teste de propriedade para alerta e botão de pagamento
    - **Propriedade 6: Alerta da página de assinatura reflete estado corretamente**
    - **Propriedade 7: Botão "Pagar agora" visível quando há faturas pendentes/vencidas**
    - **Propriedade 8: Seleção da fatura mais recente para pagamento**
    - **Valida: Requisitos 4.3, 4.4, 4.5, 5.1, 5.2**

- [x] 6. Checkpoint final — Validação completa
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude definidas no design
- Testes unitários validam exemplos específicos e edge cases
- A implementação é exclusivamente no frontend (JavaScript/JSX), sem alterações no backend ou banco de dados
- O `moment.js` já está disponível no projeto para cálculos de data
