<!-- 
TEMPLATE DE DOCUMENTAÇÃO DA API
Este arquivo é um template que gera a documentação final.
Para gerar a documentação, execute: php generate_docs.php
Gerado automaticamente em: 2025-10-26 14:52:20
-->

# Documentação da API v1

## Visão Geral

Esta API RESTful fornece acesso ao sistema de agendamento de compromissos com suporte multi-tenant. Todos os endpoints requerem autenticação via token Bearer e são isolados por tenant.

**URL Base:** `https://agenda4.nowai.com.br/api/v1`

## Autenticação

Todos os endpoints da API (exceto login) requerem autenticação usando tokens de API.

### Cabeçalhos de Autenticação

A API suporta dois métodos de autenticação:

#### Método 1: Authorization Bearer (Padrão)
```
Authorization: Bearer {token}
Content-Type: application/json
```

#### Método 2: X-API-Token (Alternativo)
```
X-API-Token: {token}
Content-Type: application/json
```

**Nota:** O cabeçalho `X-API-Token` é uma alternativa ao `Authorization` para casos onde proxies ou servidores web removem o cabeçalho Authorization. A API tentará primeiro o cabeçalho Authorization e, se não encontrado, usará o X-API-Token.

### Isolamento Multi-Tenant

A API implementa isolamento automático por tenant (negócio). Quando você faz login e recebe um token, todas as operações subsequentes são automaticamente isoladas para o seu negócio específico.

**Como funciona:**
1. O token de autenticação contém o `user_id` do usuário logado
2. A API consulta automaticamente a tabela `business` usando o `user_id` para obter o `business_id` (campo `uid`)
3. Todas as operações (criar, listar, atualizar agendamentos, etc.) são automaticamente filtradas por este `business_id`

**Importante:** Você não precisa (e não deve) especificar o `business_id` manualmente nas requisições. O sistema determina automaticamente baseado no seu token de autenticação.

## Limitação de Taxa

A API implementa limitação de taxa com diferentes limites por endpoint:

- **Login:** 20 requisições/hora, 5 requisições/minuto
- **Validação de Token:** 1000 requisições/hora, 60 requisições/minuto
- **Renovação de Token:** 100 requisições/hora, 10 requisições/minuto
- **Outros endpoints:** 500 requisições/hora, 30 requisições/minuto

Cabeçalhos de limite de taxa são incluídos nas respostas:
- `X-RateLimit-Limit-Hour`: Limite por hora
- `X-RateLimit-Remaining-Hour`: Requisições restantes por hora
- `X-RateLimit-Limit-Minute`: Limite por minuto
- `X-RateLimit-Remaining-Minute`: Requisições restantes por minuto

## Formato de Resposta

Todas as respostas seguem um formato consistente:

### Resposta de Sucesso
```json
{
  "success": true,
  "message": "Mensagem de sucesso",
  "data": {},
  "meta": {
    "timestamp": "2024-01-01T12:00:00+00:00",
    "version": "1.0"
  }
}
```

### Resposta de Erro
```json
{
  "success": false,
  "message": "Mensagem de erro",
  "errors": {},
  "meta": {
    "timestamp": "2024-01-01T12:00:00+00:00",
    "version": "1.0"
  }
}
```

### Listas com Paginação
Para endpoints que retornam listas, a paginação vem em `meta.pagination`:

```json
{
  "success": true,
  "message": "Itens listados com sucesso",
  "data": [
    { "id": 1, "name": "Item A" }
  ],
  "meta": {
    "timestamp": "2024-01-01T12:00:00+00:00",
    "version": "1.0",
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 100,
      "total_pages": 5,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

## Endpoints

### Informações Gerais

#### GET /info
Obter informações e status da API.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/info \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "api_version": "1.0",
    "status": "active",
    "server_time": "2024-01-01 12:00:00"
  }
}
```

#### GET /health
Endpoint de verificação de saúde.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/health \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01 12:00:00"
  }
}
```

### Autenticação

#### POST /auth/login
Autenticar usuário e obter token de acesso.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "usuario@exemplo.com",
    "password": "senha123"
  }'
```

**Corpo da Requisição:**
```json
{
  "email": "usuario@exemplo.com",
  "password": "senha123"
}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "token": "token_base64_codificado",
    "user": {
      "id": 1,
      "name": "Nome do Usuário",
      "email": "usuario@exemplo.com"
    },
    "expires_in": 86400
  }
}
```

#### POST /auth/validate
Validar token atual.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/auth/validate \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "user": {
      "id": 1,
      "name": "Nome do Usuário",
      "email": "usuario@exemplo.com"
    }
  }
}
```

#### POST /auth/refresh
Renovar token de acesso.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/auth/refresh \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "token": "novo_token_base64_codificado",
    "expires_in": 86400
  }
}
```

#### POST /auth/logout
Fazer logout e invalidar token.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/auth/logout \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "message": "Logout realizado com sucesso"
}
```

### Serviços

#### GET /services
Obter lista de serviços com paginação e filtros.

**Parâmetros de Consulta:**
- `page` (int): Número da página (padrão: 1)
- `limit` (int): Itens por página (padrão: 20, máx: 100)
- `search` (string): Buscar no nome e descrição do serviço
- `status` (int): Filtrar por status (0=inativo, 1=ativo)
- `order_by` (string): Campo de ordenação (name, price, duration)
- `order_dir` (string): Direção da ordenação (asc, desc)

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/services?page=1&limit=20&search=corte&status=1&order_by=name&order_dir=asc" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Corte de Cabelo",
      "description": "Serviço profissional de corte de cabelo",
      "duration": 30,
      "price": 25.00,
      "status": 1,
      "created_at": "2024-01-01 12:00:00"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 100,
      "total_pages": 5,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

#### GET /services/{id}
Obter serviço específico por ID.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/services/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Corte de Cabelo",
    "description": "Serviço profissional de corte de cabelo",
    "duration": 30,
    "price": 25.00,
    "status": 1,
    "created_at": "2024-01-01 12:00:00"
  }
}
```

#### POST /services
Criar novo serviço.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/services \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Novo Serviço",
    "description": "Descrição do serviço",
    "duration": 45,
    "price": 30.00,
    "status": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "name": "Novo Serviço",
  "description": "Descrição do serviço",
  "duration": 45,
  "price": 30.00,
  "status": 1
}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "Novo Serviço",
    "description": "Descrição do serviço",
    "duration": 45,
    "price": 30.00,
    "status": 1,
    "created_at": "2024-01-01 12:00:00"
  }
}
```

#### PUT /services/{id}
Atualizar serviço existente.

**Exemplo curl:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/services/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Serviço Atualizado",
    "description": "Descrição atualizada",
    "duration": 60,
    "price": 35.00,
    "status": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "name": "Serviço Atualizado",
  "description": "Descrição atualizada",
  "duration": 60,
  "price": 35.00,
  "status": 1
}
```

#### DELETE /services/{id}
Excluir serviço.

**Exemplo curl:**
```bash
curl -X DELETE https://agenda4.nowai.com.br/api/v1/services/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "message": "Serviço excluído com sucesso"
}
```

### Profissionais

#### GET /professionals
Obter lista de profissionais com paginação e filtros.

**Parâmetros de Consulta:**
- `page` (int): Número da página (padrão: 1)
- `limit` (int): Itens por página (padrão: 20, máx: 100)
- `search` (string): Buscar no nome e email do profissional
- `status` (int): Filtrar por status (0=inativo, 1=ativo)
- `location_id` (int): Filtrar por localização
 - `service_id` (int): Filtrar profissionais que prestam o serviço informado
 - `order_by` (string): Campo de ordenação (ex.: name)
 - `order_dir` (string): Direção da ordenação (asc, desc)

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/professionals?page=1&limit=20&search=João&status=1&location_id=1&service_id=1&order_by=name&order_dir=asc" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "João Silva",
      "email": "joao@exemplo.com",
      "phone": "+5511999999999",
      "designation": "Cabeleireiro Sênior",
      "status": 1,
      "location_id": 1,
      "created_at": "2024-01-01 12:00:00"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 50,
      "total_pages": 3,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

#### GET /professionals/{id}
Obter profissional específico por ID.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/professionals/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

#### POST /professionals
Criar novo profissional.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/professionals \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Maria Santos",
    "email": "maria@exemplo.com",
    "phone": "+5511888888888",
    "designation": "Especialista em Cabelo",
    "password": "senha_segura",
    "status": 1,
    "location_id": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "name": "Maria Santos",
  "email": "maria@exemplo.com",
  "phone": "+5511888888888",
  "designation": "Especialista em Cabelo",
  "password": "senha_segura",
  "status": 1,
  "location_id": 1
}
```

#### PUT /professionals/{id}
Atualizar profissional existente.

**Exemplo curl:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/professionals/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva Atualizado",
    "email": "joao.novo@exemplo.com",
    "phone": "+5511777777777",
    "designation": "Cabeleireiro Master",
    "status": 1,
    "location_id": 1
  }'
```

#### DELETE /professionals/{id}
Excluir profissional.

**Exemplo curl:**
```bash
curl -X DELETE https://agenda4.nowai.com.br/api/v1/professionals/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

#### GET /professionals/{id}/working-days
Obter dias de trabalho do profissional.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/professionals/1/working-days \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "working_days": [
      {
        "day": "monday",
        "is_working": true
      },
      {
        "day": "tuesday",
        "is_working": true
      }
    ]
  }
}
```

#### GET /professionals/{id}/working-hours/{day}
Obter horários de trabalho do profissional para dia específico.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/professionals/1/working-hours/monday \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "working_hours": [
      {
        "start_time": "09:00",
        "end_time": "17:00"
      }
    ]
  }
}
```

#### GET /professionals/{id}/availability
Verificar disponibilidade do profissional para data e serviço específicos.

**Parâmetros de Consulta:**
- `date` (string): Data no formato YYYY-MM-DD
- `service_id` (int): ID do serviço

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/professionals/1/availability?date=2024-01-01&service_id=1" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "available_slots": [
      {
        "time": "09:00",
        "datetime": "2024-01-01 09:00"
      },
      {
        "time": "09:30",
        "datetime": "2024-01-01 09:30"
      }
    ]
  }
}
```

### Agendamentos

#### GET /appointments
Obter lista de agendamentos com paginação e filtros.

**Parâmetros de Consulta:**
- `page` (int): Número da página (padrão: 1)
- `limit` (int): Itens por página (padrão: 20, máx: 100)
- `date_from` (string): Filtro de data inicial (YYYY-MM-DD)
- `date_to` (string): Filtro de data final (YYYY-MM-DD)
- `status` (int): Filtrar por status (0=pendente, 1=confirmado, 2=cancelado)
- `professional_id` (int): Filtrar por profissional
- `service_id` (int): Filtrar por serviço

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/appointments?page=1&limit=20&date_from=2024-01-01&date_to=2024-01-31&status=1&professional_id=1&service_id=1" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "customer_name": "Nome do Cliente",
      "customer_email": "cliente@exemplo.com",
      "customer_phone": "+5511999999999",
      "service_id": 1,
      "service_name": "Corte de Cabelo",
      "professional_id": 1,
      "professional_name": "João Silva",
      "appointment_date": "2024-01-01",
      "appointment_time": "10:00",
      "status": 1,
      "created_at": "2024-01-01 08:00:00"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 200,
      "total_pages": 10,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

#### GET /appointments/{id}
Obter agendamento específico por ID.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/appointments/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

#### POST /appointments
Criar novo agendamento.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/appointments \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Nome do Cliente",
    "customer_email": "cliente@exemplo.com",
    "customer_phone": "+5511999999999",
    "service_id": 1,
    "professional_id": 1,
    "appointment_date": "2024-01-01",
    "appointment_time": "10:00",
    "notes": "Requisitos especiais"
  }'
```

**Corpo da Requisição:**
```json
{
  "customer_name": "Nome do Cliente",
  "customer_email": "cliente@exemplo.com",
  "customer_phone": "+5511999999999",
  "service_id": 1,
  "professional_id": 1,
  "appointment_date": "2024-01-01",
  "appointment_time": "10:00",
  "notes": "Requisitos especiais"
}
```

#### PUT /appointments/{id}
Atualizar agendamento existente.

**Exemplo curl:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/appointments/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Nome Atualizado",
    "customer_email": "novo@exemplo.com",
    "customer_phone": "+5511888888888",
    "service_id": 2,
    "professional_id": 1,
    "appointment_date": "2024-01-02",
    "appointment_time": "14:00",
    "notes": "Observações atualizadas"
  }'
```

#### DELETE /appointments/{id}
Excluir agendamento.

**Exemplo curl:**
```bash
curl -X DELETE https://agenda4.nowai.com.br/api/v1/appointments/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

#### PUT /appointments/{id}/status
Atualizar status do agendamento.

**Exemplo curl:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/appointments/1/status \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "status": 1
}
```

#### GET /appointments/availability
Verificar disponibilidade de agendamento.

**Parâmetros de Consulta:**
- `date` (string): Data no formato YYYY-MM-DD
- `service_id` (int): ID do serviço
- `professional_id` (int, opcional): ID do profissional

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/appointments/availability?date=2024-01-01&service_id=1&professional_id=1" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "available_slots": [
      {
        "time": "09:00",
        "datetime": "2024-01-01 09:00"
      }
    ]
  }
}
```

**Notas sobre Pagamentos:**
- Após criar um agendamento, você pode gerar um link de pagamento usando `POST /appointments/{id}/payment-link`.
- Para verificar se o pagamento foi realizado, use `GET /appointments/{id}/payment-status`.
- Consulte a seção [Pagamentos](#pagamentos) para mais detalhes sobre os endpoints de pagamento.

#### GET /professionals/{id}/available-days
Listar dias com pelo menos um horário livre em um intervalo.

**Parâmetros de Consulta:**
- `service_id` (int): ID do serviço (obrigatório)
- `days` (int): Número de dias a partir da data inicial (padrão: 7, máx: 31)
- `date` (string, opcional): Data inicial no formato YYYY-MM-DD (padrão: hoje)

**Exemplos curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/professionals/1/available-days?service_id=1&days=7" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/professionals/1/available-days?service_id=1&days=10&date=2025-11-02" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    { "date": "2025-11-01", "slots_count": 4 },
    { "date": "2025-11-02", "slots_count": 6 }
  ]
}
```

**Notas:**
- Apenas dias com pelo menos um horário livre são retornados.
- A lógica de disponibilidade considera duração do serviço, dias/horários de trabalho, pausas e conflitos com agendamentos existentes.
- O escopo multi-tenant é aplicado automaticamente com base no token de autenticação.

### Pagamentos

#### POST /appointments/{id}/payment-link
Gerar link de pagamento para um agendamento existente.

Este endpoint cria uma preferência de pagamento no Mercado Pago e retorna o link para o cliente pagar. O agendamento deve existir e ter status `pending` (ou outro status permitido).

**Exemplo curl:**
```bash
curl -X POST "https://agenda4.nowai.com.br/api/v1/appointments/123/payment-link" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Corpo da Requisição:**
```json
{}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "appointment_id": 123,
    "payment_link": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=1234567890-abcdef",
    "preference_id": "1234567890-abcdef",
    "amount": 120.00,
    "currency": "BRL",
    "status": "pending",
    "payment_method": "mercadopago"
  }
}
```

**Notas:**
- O Mercado Pago deve estar habilitado e configurado para o tenant.
- O valor é calculado automaticamente considerando preço base, extras, cupons e taxas aplicados ao agendamento.
- O link de pagamento expira após determinado tempo (configurado no Mercado Pago).
- Se o agendamento já possui um pagamento verificado, retorna erro.

#### GET /appointments/{id}/payment-status
Verificar status do pagamento de um agendamento.

Este endpoint verifica se o pagamento foi realizado e retorna o status atual. Útil para implementar polling no chatbot enquanto aguarda confirmação do pagamento.

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/appointments/123/payment-status" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta (pagamento verificado):**
```json
{
  "success": true,
  "data": {
    "appointment_id": 123,
    "has_payment": true,
    "payment_status": "verified",
    "payment_method": "mercadopago",
    "amount": 120.00,
    "paid_at": "2025-11-05 08:30:00",
    "payment_id": "12345"
  }
}
```

**Resposta (aguardando pagamento):**
```json
{
  "success": true,
  "data": {
    "appointment_id": 123,
    "has_payment": true,
    "payment_status": "pending",
    "payment_method": "mercadopago",
    "amount": 120.00,
    "preference_id": "1234567890-abcdef",
    "payment_id": null,
    "paid_at": null
  }
}
```

**Resposta (sem link gerado):**
```json
{
  "success": true,
  "data": {
    "appointment_id": 123,
    "has_payment": false,
    "payment_status": "none",
    "message": "No payment link generated yet"
  }
}
```

**Status possíveis:**
- `none`: Nenhum link de pagamento foi gerado ainda
- `pending`: Link gerado, aguardando pagamento do cliente
- `approved`: Pagamento aprovado no Mercado Pago, mas ainda não registrado no sistema
- `verified`: Pagamento confirmado e registrado no sistema
- `rejected`: Pagamento rejeitado
- `expired`: Link de pagamento expirado ou inválido

**Notas:**
- Quando o status muda para `verified`, o pagamento é automaticamente registrado na tabela `payment_user`.
- Recomenda-se fazer polling a cada 5-10 segundos enquanto o status for `pending`.
- Se o status for `verified`, o pagamento foi confirmado e o agendamento pode prosseguir normalmente.

### Clientes

#### GET /customers
Obter lista de clientes com paginação e filtros.

**Parâmetros de Consulta:**
- `page` (int): Número da página (padrão: 1)
- `limit` (int): Itens por página (padrão: 20, máx: 100)
- `search` (string): Buscar no nome, email ou telefone do cliente
- `status` (int): Filtrar por status (0=inativo, 1=ativo)
- `disabled` (int): Filtrar por desabilitado (0=não, 1=sim)
- `order_by` (string): Campo de ordenação (ex.: name, email, created_at)
- `order_dir` (string): Direção da ordenação (asc, desc)

**Exemplo curl:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/customers?page=1&limit=20&search=João&status=1&order_by=name&order_dir=asc" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "João Silva",
      "email": "joao@exemplo.com",
      "phone": "+5511999999999",
      "gender": "male",
      "time_zone": "America/Sao_Paulo",
      "details": "Cliente preferencial",
      "status": 1,
      "disabled": 0,
      "image": "assets/images/no-photo.png",
      "thumb": "assets/images/no-photo-sm.png",
      "created_at": "2024-01-01 12:00:00"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 20,
      "total": 100,
      "total_pages": 5,
      "has_next": true,
      "has_prev": false
    }
  }
}
```

#### GET /customers/{id}
Obter cliente específico por ID.

**Exemplo curl:**
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/customers/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "João Silva",
    "email": "joao@exemplo.com",
    "phone": "+5511999999999",
    "gender": "male",
    "time_zone": "America/Sao_Paulo",
    "details": "Cliente preferencial",
    "status": 1,
    "disabled": 0,
    "image": "assets/images/no-photo.png",
    "thumb": "assets/images/no-photo-sm.png",
    "total_appointments": 15,
    "created_at": "2024-01-01 12:00:00"
  }
}
```

#### POST /customers
Criar novo cliente.

**Exemplo curl:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/customers \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Maria Santos",
    "email": "maria@exemplo.com",
    "phone": "+5511888888888",
    "gender": "female",
    "time_zone": "America/Sao_Paulo",
    "details": "Cliente novo",
    "password": "senha_segura",
    "status": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "name": "Maria Santos",
  "email": "maria@exemplo.com",
  "phone": "+5511888888888",
  "gender": "male",
  "time_zone": "America/Sao_Paulo",
  "details": "Informações adicionais do cliente",
  "password": "senha_segura",
  "status": 1,
  "disabled": 0
}
```

**Campos Obrigatórios:**
- `name` (string): Nome do cliente
- `email` (string): Email do cliente (deve ser único)

**Campos Opcionais:**
- `phone` (string): Telefone do cliente (deve ser único se fornecido)
- `password` (string): Senha do cliente (se não fornecido, será gerada automaticamente)
- `gender` (string): Gênero (male, female, other)
- `time_zone` (string): Fuso horário
- `details` (string): Detalhes adicionais
- `status` (int): Status (0=inativo, 1=ativo, padrão: 1)
- `disabled` (int): Desabilitado (0=não, 1=sim, padrão: 0)
- `image` (string): URL da imagem
- `thumb` (string): URL da miniatura
- `role` (string): Papel do usuário (padrão: "customer")

**Resposta:**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "Maria Santos",
    "email": "maria@exemplo.com",
    "phone": "+5511888888888",
    "gender": "female",
    "time_zone": "America/Sao_Paulo",
    "details": "Cliente novo",
    "status": 1,
    "disabled": 0,
    "created_at": "2024-01-01 12:00:00",
    "generated_password": "1f4f6066cffdc90a"
  }
}
```

**Nota:** O campo `generated_password` aparece na resposta apenas quando a senha foi gerada automaticamente (ou seja, quando o campo `password` não foi fornecido na requisição). Quando uma senha é fornecida pelo usuário, ela não é retornada na resposta por questões de segurança.

#### PUT /customers/{id}
Atualizar cliente existente.

**Exemplo curl:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/customers/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva Atualizado",
    "email": "joao.novo@exemplo.com",
    "phone": "+5511777777777",
    "gender": "male",
    "details": "Informações atualizadas",
    "status": 1
  }'
```

**Corpo da Requisição:**
```json
{
  "name": "João Silva Atualizado",
  "email": "joao.novo@exemplo.com",
  "phone": "+5511777777777",
  "gender": "male",
  "time_zone": "America/Sao_Paulo",
  "details": "Informações atualizadas",
  "status": 1,
  "disabled": 0,
  "password": "nova_senha_segura"
}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "João Silva Atualizado",
    "email": "joao.novo@exemplo.com",
    "phone": "+5511777777777",
    "gender": "male",
    "time_zone": "America/Sao_Paulo",
    "details": "Informações atualizadas",
    "status": 1,
    "disabled": 0,
    "created_at": "2024-01-01 12:00:00"
  }
}
```

#### DELETE /customers/{id}
Excluir cliente.

**Exemplo curl:**
```bash
curl -X DELETE https://agenda4.nowai.com.br/api/v1/customers/1 \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "message": "Cliente excluído com sucesso"
}
```

**Notas:**
- Não é possível excluir clientes que possuem agendamentos existentes. Primeiro, cancele ou exclua os agendamentos.
- O campo `password` nunca é retornado nas respostas por questões de segurança.
- A senha é automaticamente gerada se não fornecida na criação. Quando gerada automaticamente, ela aparece no campo `generated_password` na resposta para que possa ser informada ao cliente.
- Quando uma senha é fornecida pelo usuário na criação, ela não é retornada na resposta por segurança.
- Email e telefone devem ser únicos dentro do tenant.

## Códigos de Erro

- **400** - Requisição Inválida: Dados de entrada inválidos
- **401** - Não Autorizado: Token inválido ou ausente
- **403** - Proibido: Acesso negado
- **404** - Não Encontrado: Recurso não encontrado
- **409** - Conflito: Conflito de recurso (ex: email duplicado)
- **422** - Entidade Não Processável: Falha na validação
- **429** - Muitas Requisições: Limite de taxa excedido
- **500** - Erro Interno do Servidor: Erro do servidor

## Recursos de Segurança

1. **Limitação de Taxa**: Diferentes limites por tipo de endpoint
2. **Validação de Entrada**: Validação e sanitização abrangente
3. **Proteção CORS**: Origens permitidas configuráveis
4. **Cabeçalhos de Segurança**: Proteção XSS, opções de tipo de conteúdo, etc.
5. **Log de Segurança**: Log automático de eventos de segurança
6. **Autenticação Baseada em Token**: Validação segura de token
7. **Isolamento de Tenant**: Todos os dados são isolados por tenant

## Exemplos de Fluxo Completo

### Exemplo de Fluxo de Trabalho Completo

1. **Login:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@exemplo.com",
    "password": "senha"
  }'
```

2. **Criar Serviço:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/services \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Corte de Cabelo",
    "description": "Corte profissional de cabelo",
    "duration": 30,
    "price": 25.00,
    "status": 1
  }'
```

3. **Criar Profissional:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/professionals \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@exemplo.com",
    "phone": "+5511999999999",
    "designation": "Cabeleireiro",
    "password": "senha_segura",
    "status": 1,
    "location_id": 1
  }'
```

4. **Verificar Disponibilidade:**
```bash
curl -X GET "https://agenda4.nowai.com.br/api/v1/appointments/availability?date=2024-01-01&service_id=1&professional_id=1" \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

5. **Criar Agendamento:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/appointments \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Maria Cliente",
    "customer_email": "maria@exemplo.com",
    "customer_phone": "+5511888888888",
    "service_id": 1,
    "professional_id": 1,
    "appointment_date": "2024-01-01",
    "appointment_time": "10:00",
    "notes": "Primeira visita"
  }'
```

6. **Confirmar Agendamento:**
```bash
curl -X PUT https://agenda4.nowai.com.br/api/v1/appointments/1/status \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": 1
  }'
```

### Exemplo de Fluxo com Pagamento

1. **Criar Agendamento:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/appointments \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "service_id": 1,
    "staff_id": 1,
    "date": "2024-01-01",
    "time": "10:00",
    "note": "Agendamento com pagamento"
  }'
```

2. **Gerar Link de Pagamento:**
```bash
curl -X POST https://agenda4.nowai.com.br/api/v1/appointments/1/payment-link \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "appointment_id": 1,
    "payment_link": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=...",
    "preference_id": "1234567890-abcdef",
    "amount": 120.00,
    "currency": "BRL",
    "status": "pending",
    "payment_method": "mercadopago"
  }
}
```

3. **Enviar link para o cliente** (via chatbot, email, etc.)

4. **Verificar Status do Pagamento** (polling a cada 5-10 segundos):
```bash
curl -X GET https://agenda4.nowai.com.br/api/v1/appointments/1/payment-status \
  -H "X-API-Token: SEU_TOKEN" \
  -H "Content-Type: application/json"
```

**Resposta (pagamento pendente):**
```json
{
  "success": true,
  "data": {
    "appointment_id": 1,
    "has_payment": true,
    "payment_status": "pending",
    "payment_method": "mercadopago",
    "amount": 120.00
  }
}
```

**Resposta (pagamento confirmado):**
```json
{
  "success": true,
  "data": {
    "appointment_id": 1,
    "has_payment": true,
    "payment_status": "verified",
    "payment_method": "mercadopago",
    "amount": 120.00,
    "paid_at": "2024-01-01 10:30:00",
    "payment_id": "12345"
  }
}
```

**Notas do Fluxo:**
- O agendamento é criado primeiro com status `pending`
- Após criar, pergunte ao cliente se deseja pagar agora
- Se sim, gere o link de pagamento e envie ao cliente
- Implemente polling no chatbot para verificar status a cada 5-10 segundos
- Quando `payment_status` for `verified`, o pagamento foi confirmado automaticamente
- O agendamento pode prosseguir normalmente após confirmação do pagamento

## Testes

Para fins de teste, você pode usar ferramentas como:
- **Postman**: Importe a coleção da API
- **curl**: Testes via linha de comando
- **Insomnia**: Cliente REST
- **HTTPie**: Cliente HTTP via linha de comando

## Suporte

Para suporte da API e dúvidas, entre em contato com a equipe de desenvolvimento.