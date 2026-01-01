# 📋 PLANO DE IMPLEMENTAÇÃO: SISTEMA DE VENDAS E CATÁLOGO

## 🎯 OBJETIVO

Implementar módulo completo de vendas e catálogo de produtos no HelpChatsV2, permitindo:
- Cadastro de produtos físicos e serviços
- Categorização de produtos
- Envio de produtos via WhatsApp (imagem + texto)
- Geração de pedidos com cupom digital
- Controle de permissões por usuário

---

## 📊 DEFINIÇÕES TÉCNICAS

### Requisitos Confirmados:
✅ **Tipos:** Produtos físicos e serviços (sem variações)  
✅ **Estoque:** Opcional (não implementar controle de estoque)  
✅ **Imagens:** Por link (não fazer upload)  
✅ **Envio:** Múltiplos produtos podem ser enviados  
✅ **Pedidos:** Gerar pedido com cupom digital via WhatsApp  
✅ **Pagamento:** Não integrar ainda  
✅ **Permissões:** Habilitar controle por usuário  

---

## 🗂️ ESTRUTURA DE TASKS

### **FASE 1: BACKEND - MODELOS E BANCO DE DADOS** (Prioridade: ALTA)

#### Task 1.1: Criar Migration - ProductCategory
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-product-categories.ts`

**Descrição:**
- Criar tabela `ProductCategories`
- Campos: id, name, description, image (URL), order, isActive, companyId, createdAt, updatedAt
- Adicionar foreign key para Company
- Adicionar índices: companyId, isActive

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Tabela criada no banco
- [ ] Relacionamento com Company funcionando

**Estimativa:** 1h

---

#### Task 1.2: Criar Migration - Products
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-products.ts`

**Descrição:**
- Criar tabela `Products`
- Campos: id, name, description, image (URL), images (JSONB array de URLs), price, originalPrice, isAvailable, isHighlighted, isPromotion, type (physical/service), customFields (JSONB), categoryId, companyId, createdAt, updatedAt
- Adicionar foreign keys: categoryId → ProductCategories, companyId → Company
- Adicionar índices: companyId, categoryId, isAvailable, type

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Tabela criada no banco
- [ ] Relacionamentos funcionando
- [ ] Campo type suporta 'physical' e 'service'

**Estimativa:** 1.5h

---

#### Task 1.3: Criar Migration - Orders (Pedidos)
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-orders.ts`

**Descrição:**
- Criar tabela `Orders`
- Campos: id, orderNumber (único), status (pending/confirmed/cancelled), total, discount, notes, contactId, ticketId, companyId, userId, createdAt, updatedAt
- Adicionar foreign keys: contactId → Contacts, ticketId → Tickets, companyId → Company, userId → Users
- Adicionar índices: companyId, contactId, ticketId, orderNumber, status

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Tabela criada no banco
- [ ] orderNumber é único por company
- [ ] Relacionamentos funcionando

**Estimativa:** 1.5h

---

#### Task 1.4: Criar Migration - OrderItems
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-order-items.ts`

**Descrição:**
- Criar tabela `OrderItems`
- Campos: id, orderId, productId, productName (snapshot), productImage (snapshot), quantity, unitPrice, totalPrice, createdAt, updatedAt
- Adicionar foreign keys: orderId → Orders, productId → Products
- Adicionar índices: orderId, productId

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Tabela criada no banco
- [ ] Relacionamentos funcionando
- [ ] Campos snapshot para histórico

**Estimativa:** 1h

---

#### Task 1.5: Criar Model - ProductCategory
**Arquivo:** `backend/src/models/ProductCategory.ts`

**Descrição:**
- Criar modelo Sequelize para ProductCategory
- Definir relacionamentos: belongsTo Company, hasMany Products
- Adicionar validações: name obrigatório, image URL válida
- Adicionar hooks: beforeCreate para definir order se não informado

**Critérios de Aceitação:**
- [ ] Model criado seguindo padrão do sistema
- [ ] Relacionamentos configurados
- [ ] Validações funcionando
- [ ] Adicionado ao index.ts do database

**Estimativa:** 1h

---

#### Task 1.6: Criar Model - Product
**Arquivo:** `backend/src/models/Product.ts`

**Descrição:**
- Criar modelo Sequelize para Product
- Definir relacionamentos: belongsTo Company, belongsTo ProductCategory
- Adicionar validações: name obrigatório, price >= 0, image URL válida, type in ['physical', 'service']
- Adicionar métodos: isPromotion() (retorna se originalPrice > price)

**Critérios de Aceitação:**
- [ ] Model criado seguindo padrão do sistema
- [ ] Relacionamentos configurados
- [ ] Validações funcionando
- [ ] Métodos auxiliares implementados
- [ ] Adicionado ao index.ts do database

**Estimativa:** 1.5h

---

#### Task 1.7: Criar Model - Order
**Arquivo:** `backend/src/models/Order.ts`

**Descrição:**
- Criar modelo Sequelize para Order
- Definir relacionamentos: belongsTo Company, belongsTo Contact, belongsTo Ticket, belongsTo User, hasMany OrderItems
- Adicionar validações: total >= 0, status in ['pending', 'confirmed', 'cancelled']
- Adicionar hooks: beforeCreate para gerar orderNumber único
- Adicionar método: calculateTotal() (soma dos items)

**Critérios de Aceitação:**
- [ ] Model criado seguindo padrão do sistema
- [ ] Relacionamentos configurados
- [ ] Validações funcionando
- [ ] orderNumber gerado automaticamente
- [ ] Adicionado ao index.ts do database

**Estimativa:** 2h

---

#### Task 1.8: Criar Model - OrderItem
**Arquivo:** `backend/src/models/OrderItem.ts`

**Descrição:**
- Criar modelo Sequelize para OrderItem
- Definir relacionamentos: belongsTo Order, belongsTo Product
- Adicionar validações: quantity > 0, unitPrice >= 0
- Adicionar hooks: beforeCreate para calcular totalPrice

**Critérios de Aceitação:**
- [ ] Model criado seguindo padrão do sistema
- [ ] Relacionamentos configurados
- [ ] Validações funcionando
- [ ] totalPrice calculado automaticamente
- [ ] Adicionado ao index.ts do database

**Estimativa:** 1h

---

### **FASE 2: BACKEND - SERVICES** (Prioridade: ALTA)

#### Task 2.1: Criar ProductCategoryService - List
**Arquivo:** `backend/src/services/ProductCategoryService/ListProductCategoryService.ts`

**Descrição:**
- Listar categorias de uma empresa
- Filtros: isActive (opcional)
- Ordenação: order ASC, name ASC
- Incluir contagem de produtos por categoria

**Critérios de Aceitação:**
- [ ] Lista categorias da empresa do usuário
- [ ] Filtros funcionando
- [ ] Ordenação correta
- [ ] Contagem de produtos incluída

**Estimativa:** 1h

---

#### Task 2.2: Criar ProductCategoryService - Show
**Arquivo:** `backend/src/services/ProductCategoryService/ShowProductCategoryService.ts`

**Descrição:**
- Buscar categoria por ID
- Validar se pertence à empresa do usuário
- Incluir produtos relacionados (opcional)

**Critérios de Aceitação:**
- [ ] Retorna categoria se existir e pertencer à empresa
- [ ] Retorna erro se não encontrado
- [ ] Produtos relacionados opcionais

**Estimativa:** 0.5h

---

#### Task 2.3: Criar ProductCategoryService - Create
**Arquivo:** `backend/src/services/ProductCategoryService/CreateProductCategoryService.ts`

**Descrição:**
- Criar nova categoria
- Validar dados de entrada
- Definir order automaticamente se não informado
- Associar à empresa do usuário

**Critérios de Aceitação:**
- [ ] Categoria criada com sucesso
- [ ] Validações funcionando
- [ ] Order definido automaticamente
- [ ] Associada à empresa correta

**Estimativa:** 1h

---

#### Task 2.4: Criar ProductCategoryService - Update
**Arquivo:** `backend/src/services/ProductCategoryService/UpdateProductCategoryService.ts`

**Descrição:**
- Atualizar categoria existente
- Validar se pertence à empresa do usuário
- Permitir atualização parcial

**Critérios de Aceitação:**
- [ ] Categoria atualizada com sucesso
- [ ] Validação de propriedade funcionando
- [ ] Atualização parcial funcionando

**Estimativa:** 1h

---

#### Task 2.5: Criar ProductCategoryService - Delete
**Arquivo:** `backend/src/services/ProductCategoryService/DeleteProductCategoryService.ts`

**Descrição:**
- Deletar categoria
- Validar se pertence à empresa do usuário
- Verificar se tem produtos associados (opcional: bloquear ou permitir)

**Critérios de Aceitação:**
- [ ] Categoria deletada com sucesso
- [ ] Validação de propriedade funcionando
- [ ] Tratamento de produtos associados

**Estimativa:** 1h

---

#### Task 2.6: Criar ProductService - List
**Arquivo:** `backend/src/services/ProductService/ListProductService.ts`

**Descrição:**
- Listar produtos de uma empresa
- Filtros: categoryId, isAvailable, isHighlighted, isPromotion, type, search (nome)
- Paginação
- Ordenação: isHighlighted DESC, name ASC
- Incluir categoria relacionada

**Critérios de Aceitação:**
- [ ] Lista produtos da empresa do usuário
- [ ] Todos os filtros funcionando
- [ ] Paginação implementada
- [ ] Busca por nome funcionando
- [ ] Categoria incluída

**Estimativa:** 2h

---

#### Task 2.7: Criar ProductService - Show
**Arquivo:** `backend/src/services/ProductService/ShowProductService.ts`

**Descrição:**
- Buscar produto por ID
- Validar se pertence à empresa do usuário
- Incluir categoria relacionada

**Critérios de Aceitação:**
- [ ] Retorna produto se existir e pertencer à empresa
- [ ] Retorna erro se não encontrado
- [ ] Categoria incluída

**Estimativa:** 0.5h

---

#### Task 2.8: Criar ProductService - Create
**Arquivo:** `backend/src/services/ProductService/CreateProductService.ts`

**Descrição:**
- Criar novo produto
- Validar dados de entrada
- Validar se categoria pertence à empresa
- Associar à empresa do usuário
- Se originalPrice não informado, usar price

**Critérios de Aceitação:**
- [ ] Produto criado com sucesso
- [ ] Validações funcionando
- [ ] Categoria validada
- [ ] Associado à empresa correta
- [ ] originalPrice padrão funcionando

**Estimativa:** 2h

---

#### Task 2.9: Criar ProductService - Update
**Arquivo:** `backend/src/services/ProductService/UpdateProductService.ts`

**Descrição:**
- Atualizar produto existente
- Validar se pertence à empresa do usuário
- Permitir atualização parcial
- Validar categoria se for alterada

**Critérios de Aceitação:**
- [ ] Produto atualizado com sucesso
- [ ] Validação de propriedade funcionando
- [ ] Atualização parcial funcionando
- [ ] Validação de categoria funcionando

**Estimativa:** 1.5h

---

#### Task 2.10: Criar ProductService - Delete
**Arquivo:** `backend/src/services/ProductService/DeleteProductService.ts`

**Descrição:**
- Deletar produto
- Validar se pertence à empresa do usuário
- Verificar se está em pedidos (opcional: bloquear ou permitir soft delete)

**Critérios de Aceitação:**
- [ ] Produto deletado com sucesso
- [ ] Validação de propriedade funcionando
- [ ] Tratamento de pedidos associados

**Estimativa:** 1h

---

#### Task 2.11: Criar ProductService - Toggle Availability
**Arquivo:** `backend/src/services/ProductService/ToggleProductAvailabilityService.ts`

**Descrição:**
- Alternar status isAvailable do produto
- Validar se pertence à empresa do usuário

**Critérios de Aceitação:**
- [ ] Status alternado com sucesso
- [ ] Validação de propriedade funcionando

**Estimativa:** 0.5h

---

#### Task 2.12: Criar ProductService - Toggle Highlight
**Arquivo:** `backend/src/services/ProductService/ToggleProductHighlightService.ts`

**Descrição:**
- Alternar status isHighlighted do produto
- Validar se pertence à empresa do usuário

**Critérios de Aceitação:**
- [ ] Status alternado com sucesso
- [ ] Validação de propriedade funcionando

**Estimativa:** 0.5h

---

#### Task 2.13: Criar OrderService - Create
**Arquivo:** `backend/src/services/OrderService/CreateOrderService.ts`

**Descrição:**
- Criar novo pedido
- Validar produtos (existência, disponibilidade, empresa)
- Criar OrderItems com snapshots
- Calcular total automaticamente
- Gerar orderNumber único
- Associar a ticket e contact

**Critérios de Aceitação:**
- [ ] Pedido criado com sucesso
- [ ] orderNumber gerado automaticamente
- [ ] Total calculado corretamente
- [ ] OrderItems criados com snapshots
- [ ] Validações funcionando

**Estimativa:** 3h

---

#### Task 2.14: Criar OrderService - List
**Arquivo:** `backend/src/services/OrderService/ListOrderService.ts`

**Descrição:**
- Listar pedidos de uma empresa
- Filtros: contactId, ticketId, status, dateRange
- Paginação
- Ordenação: createdAt DESC
- Incluir contact, ticket, items

**Critérios de Aceitação:**
- [ ] Lista pedidos da empresa
- [ ] Filtros funcionando
- [ ] Paginação implementada
- [ ] Relacionamentos incluídos

**Estimativa:** 2h

---

#### Task 2.15: Criar OrderService - Show
**Arquivo:** `backend/src/services/OrderService/ShowOrderService.ts`

**Descrição:**
- Buscar pedido por ID
- Validar se pertence à empresa do usuário
- Incluir todos os relacionamentos

**Critérios de Aceitação:**
- [ ] Retorna pedido se existir e pertencer à empresa
- [ ] Retorna erro se não encontrado
- [ ] Todos os relacionamentos incluídos

**Estimativa:** 1h

---

#### Task 2.16: Criar OrderService - Update Status
**Arquivo:** `backend/src/services/OrderService/UpdateOrderStatusService.ts`

**Descrição:**
- Atualizar status do pedido
- Validar se pertence à empresa do usuário
- Validar transições de status permitidas

**Critérios de Aceitação:**
- [ ] Status atualizado com sucesso
- [ ] Validação de propriedade funcionando
- [ ] Transições validadas

**Estimativa:** 1h

---

#### Task 2.17: Criar SendProductService - Enviar Produto via WhatsApp
**Arquivo:** `backend/src/services/ProductService/SendProductViaWhatsAppService.ts`

**Descrição:**
- Enviar produto via WhatsApp
- Validar ticket e produto
- Formatar mensagem com imagem e texto
- Usar SendWhatsAppMedia para enviar imagem
- Usar SendWhatsAppMessage para enviar texto formatado

**Formato da mensagem:**
```
*{nome do produto}*

{descrição}

💰 Preço: R$ {preço}
📦 Tipo: {Produto/Serviço}
```

**Critérios de Aceitação:**
- [ ] Produto enviado com sucesso
- [ ] Imagem enviada (se houver)
- [ ] Texto formatado corretamente
- [ ] Validações funcionando

**Estimativa:** 2h

---

#### Task 2.18: Criar SendProductService - Enviar Múltiplos Produtos
**Arquivo:** `backend/src/services/ProductService/SendMultipleProductsViaWhatsAppService.ts`

**Descrição:**
- Enviar múltiplos produtos via WhatsApp
- Validar ticket e produtos
- Enviar cada produto individualmente
- Adicionar delay entre envios (opcional)

**Critérios de Aceitação:**
- [ ] Múltiplos produtos enviados
- [ ] Delay entre envios funcionando
- [ ] Validações funcionando

**Estimativa:** 1.5h

---

#### Task 2.19: Criar OrderService - Gerar Cupom Digital
**Arquivo:** `backend/src/services/OrderService/GenerateOrderVoucherService.ts`

**Descrição:**
- Gerar cupom digital do pedido
- Formatar mensagem com detalhes do pedido
- Incluir: número do pedido, itens, totais, data
- Enviar via WhatsApp como imagem ou texto formatado

**Formato do cupom:**
```
═══════════════════════════
    🧾 CUPOM DE PEDIDO
═══════════════════════════

📋 Pedido: #{orderNumber}
📅 Data: {data}
👤 Cliente: {nome do contato}

━━━━━━━━━━━━━━━━━━━━━━━━━
ITENS:
━━━━━━━━━━━━━━━━━━━━━━━━━

{lista de itens com quantidade e preço}

━━━━━━━━━━━━━━━━━━━━━━━━━
💰 TOTAL: R$ {total}
━━━━━━━━━━━━━━━━━━━━━━━━━

Status: {status}
```

**Critérios de Aceitação:**
- [ ] Cupom gerado com sucesso
- [ ] Formatação correta
- [ ] Enviado via WhatsApp
- [ ] Todos os dados incluídos

**Estimativa:** 3h

---

### **FASE 3: BACKEND - CONTROLLERS E ROTAS** (Prioridade: ALTA)

#### Task 3.1: Criar ProductCategoryController
**Arquivo:** `backend/src/controllers/ProductCategoryController.ts`

**Descrição:**
- Criar controller com métodos: index, show, store, update, delete
- Usar services correspondentes
- Tratar erros adequadamente
- Retornar respostas padronizadas

**Critérios de Aceitação:**
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando
- [ ] Respostas padronizadas

**Estimativa:** 2h

---

#### Task 3.2: Criar ProductController
**Arquivo:** `backend/src/controllers/ProductController.ts`

**Descrição:**
- Criar controller com métodos: index, show, store, update, delete, toggleAvailability, toggleHighlight, sendProduct, sendMultipleProducts
- Usar services correspondentes
- Tratar erros adequadamente
- Retornar respostas padronizadas

**Critérios de Aceitação:**
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando
- [ ] Respostas padronizadas

**Estimativa:** 3h

---

#### Task 3.3: Criar OrderController
**Arquivo:** `backend/src/controllers/OrderController.ts`

**Descrição:**
- Criar controller com métodos: index, show, store, updateStatus, generateVoucher
- Usar services correspondentes
- Tratar erros adequadamente
- Retornar respostas padronizadas

**Critérios de Aceitação:**
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando
- [ ] Respostas padronizadas

**Estimativa:** 2h

---

#### Task 3.4: Criar Rotas - ProductCategory
**Arquivo:** `backend/src/routes/productCategoryRoutes.ts`

**Descrição:**
- Criar rotas para categorias
- Aplicar middleware de autenticação
- Aplicar middleware de validação (se necessário)

**Rotas:**
- GET /product-categories
- GET /product-categories/:id
- POST /product-categories
- PUT /product-categories/:id
- DELETE /product-categories/:id

**Critérios de Aceitação:**
- [ ] Todas as rotas criadas
- [ ] Middlewares aplicados
- [ ] Rotas registradas no index.ts

**Estimativa:** 1h

---

#### Task 3.5: Criar Rotas - Products
**Arquivo:** `backend/src/routes/productRoutes.ts`

**Descrição:**
- Criar rotas para produtos
- Aplicar middleware de autenticação
- Aplicar middleware de validação (se necessário)

**Rotas:**
- GET /products
- GET /products/:id
- POST /products
- PUT /products/:id
- DELETE /products/:id
- POST /products/:id/toggle-availability
- POST /products/:id/toggle-highlight
- POST /products/:id/send
- POST /products/send-multiple

**Critérios de Aceitação:**
- [ ] Todas as rotas criadas
- [ ] Middlewares aplicados
- [ ] Rotas registradas no index.ts

**Estimativa:** 1.5h

---

#### Task 3.6: Criar Rotas - Orders
**Arquivo:** `backend/src/routes/orderRoutes.ts`

**Descrição:**
- Criar rotas para pedidos
- Aplicar middleware de autenticação
- Aplicar middleware de validação (se necessário)

**Rotas:**
- GET /orders
- GET /orders/:id
- POST /orders
- PUT /orders/:id/status
- POST /orders/:id/generate-voucher

**Critérios de Aceitação:**
- [ ] Todas as rotas criadas
- [ ] Middlewares aplicados
- [ ] Rotas registradas no index.ts

**Estimativa:** 1.5h

---

### **FASE 4: BACKEND - PERMISSÕES** (Prioridade: MÉDIA)

#### Task 4.1: Adicionar Permissões - ProductCategory
**Arquivo:** `backend/src/middleware/permissions.ts` (ou arquivo de permissões)

**Descrição:**
- Adicionar permissões para categorias
- Permissões: product-categories:view, product-categories:create, product-categories:update, product-categories:delete
- Aplicar nos controllers

**Critérios de Aceitação:**
- [ ] Permissões definidas
- [ ] Aplicadas nos controllers
- [ ] Testes funcionando

**Estimativa:** 1h

---

#### Task 4.2: Adicionar Permissões - Products
**Arquivo:** `backend/src/middleware/permissions.ts` (ou arquivo de permissões)

**Descrição:**
- Adicionar permissões para produtos
- Permissões: products:view, products:create, products:update, products:delete, products:send
- Aplicar nos controllers

**Critérios de Aceitação:**
- [ ] Permissões definidas
- [ ] Aplicadas nos controllers
- [ ] Testes funcionando

**Estimativa:** 1h

---

#### Task 4.3: Adicionar Permissões - Orders
**Arquivo:** `backend/src/middleware/permissions.ts` (ou arquivo de permissões)

**Descrição:**
- Adicionar permissões para pedidos
- Permissões: orders:view, orders:create, orders:update
- Aplicar nos controllers

**Critérios de Aceitação:**
- [ ] Permissões definidas
- [ ] Aplicadas nos controllers
- [ ] Testes funcionando

**Estimativa:** 1h

---

### **FASE 5: FRONTEND - COMPONENTES BASE** (Prioridade: ALTA)

#### Task 5.1: Criar Página - Catalog (Estrutura Base)
**Arquivo:** `frontend/src/pages/Catalog/index.js`

**Descrição:**
- Criar estrutura base da página
- Implementar tabs: Produtos/Serviços, Categorias, Promoções, Pedidos
- Criar layout com cards de resumo no topo
- Implementar barra de busca e filtros
- Criar grid de produtos (placeholder)

**Critérios de Aceitação:**
- [ ] Página criada e acessível
- [ ] Tabs funcionando
- [ ] Layout responsivo
- [ ] Cards de resumo (placeholder)
- [ ] Barra de busca e filtros (UI)

**Estimativa:** 4h

---

#### Task 5.2: Criar Componente - ProductCard
**Arquivo:** `frontend/src/components/ProductCard/index.js`

**Descrição:**
- Criar card de produto
- Exibir: imagem, nome, categoria, preço, status
- Badge de promoção (se aplicável)
- Badge de destaque (se aplicável)
- Menu de ações (3 pontos)
- Layout responsivo

**Critérios de Aceitação:**
- [ ] Card criado e estilizado
- [ ] Todas as informações exibidas
- [ ] Badges funcionando
- [ ] Menu de ações implementado
- [ ] Layout responsivo

**Estimativa:** 3h

---

#### Task 5.3: Criar Componente - ProductModal (Cadastro/Edição)
**Arquivo:** `frontend/src/components/ProductModal/index.js`

**Descrição:**
- Criar modal para cadastro/edição de produto
- Campos: nome, descrição, categoria, imagem (URL), imagens adicionais (URLs), preço, preço original, tipo (físico/serviço), disponível, destaque, promoção
- Validações de formulário
- Integração com API

**Critérios de Aceitação:**
- [ ] Modal criado e estilizado
- [ ] Todos os campos implementados
- [ ] Validações funcionando
- [ ] Integração com API funcionando
- [ ] Feedback de sucesso/erro

**Estimativa:** 4h

---

#### Task 5.4: Criar Componente - CategoryModal (Cadastro/Edição)
**Arquivo:** `frontend/src/components/CategoryModal/index.js`

**Descrição:**
- Criar modal para cadastro/edição de categoria
- Campos: nome, descrição, imagem (URL), ordem, ativo
- Validações de formulário
- Integração com API

**Critérios de Aceitação:**
- [ ] Modal criado e estilizado
- [ ] Todos os campos implementados
- [ ] Validações funcionando
- [ ] Integração com API funcionando
- [ ] Feedback de sucesso/erro

**Estimativa:** 2h

---

#### Task 5.5: Criar Componente - ProductSelector (Para Chat)
**Arquivo:** `frontend/src/components/ProductSelector/index.js`

**Descrição:**
- Criar componente para seleção de produtos no chat
- Modal/Modal lateral com lista de produtos
- Busca e filtros
- Seleção múltipla
- Preview do produto
- Botão para enviar

**Critérios de Aceitação:**
- [ ] Componente criado
- [ ] Lista de produtos funcionando
- [ ] Busca e filtros funcionando
- [ ] Seleção múltipla funcionando
- [ ] Preview implementado
- [ ] Integração com envio funcionando

**Estimativa:** 4h

---

### **FASE 6: FRONTEND - INTEGRAÇÃO COM API** (Prioridade: ALTA)

#### Task 6.1: Criar Service - ProductCategory API
**Arquivo:** `frontend/src/services/productCategoryApi.js`

**Descrição:**
- Criar service para comunicação com API de categorias
- Métodos: list, show, create, update, delete
- Usar axios
- Tratar erros

**Critérios de Aceitação:**
- [ ] Service criado
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando

**Estimativa:** 1h

---

#### Task 6.2: Criar Service - Product API
**Arquivo:** `frontend/src/services/productApi.js`

**Descrição:**
- Criar service para comunicação com API de produtos
- Métodos: list, show, create, update, delete, toggleAvailability, toggleHighlight, sendProduct, sendMultipleProducts
- Usar axios
- Tratar erros

**Critérios de Aceitação:**
- [ ] Service criado
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando

**Estimativa:** 1.5h

---

#### Task 6.3: Criar Service - Order API
**Arquivo:** `frontend/src/services/orderApi.js`

**Descrição:**
- Criar service para comunicação com API de pedidos
- Métodos: list, show, create, updateStatus, generateVoucher
- Usar axios
- Tratar erros

**Critérios de Aceitação:**
- [ ] Service criado
- [ ] Todos os métodos implementados
- [ ] Tratamento de erros funcionando

**Estimativa:** 1h

---

#### Task 6.4: Integrar API na Página Catalog
**Arquivo:** `frontend/src/pages/Catalog/index.js`

**Descrição:**
- Integrar chamadas de API
- Implementar listagem de produtos
- Implementar busca e filtros
- Implementar paginação
- Implementar ações (criar, editar, deletar)
- Atualizar cards de resumo

**Critérios de Aceitação:**
- [ ] Listagem funcionando
- [ ] Busca e filtros funcionando
- [ ] Paginação funcionando
- [ ] Ações funcionando
- [ ] Cards de resumo atualizados

**Estimativa:** 4h

---

#### Task 6.5: Integrar API no ProductModal
**Arquivo:** `frontend/src/components/ProductModal/index.js`

**Descrição:**
- Integrar criação/edição com API
- Implementar loading states
- Implementar feedback de sucesso/erro
- Atualizar lista após salvar

**Critérios de Aceitação:**
- [ ] Criação funcionando
- [ ] Edição funcionando
- [ ] Loading states implementados
- [ ] Feedback funcionando
- [ ] Lista atualizada após salvar

**Estimativa:** 2h

---

#### Task 6.6: Integrar API no CategoryModal
**Arquivo:** `frontend/src/components/CategoryModal/index.js`

**Descrição:**
- Integrar criação/edição com API
- Implementar loading states
- Implementar feedback de sucesso/erro
- Atualizar lista após salvar

**Critérios de Aceitação:**
- [ ] Criação funcionando
- [ ] Edição funcionando
- [ ] Loading states implementados
- [ ] Feedback funcionando
- [ ] Lista atualizada após salvar

**Estimativa:** 1.5h

---

### **FASE 7: FRONTEND - INTEGRAÇÃO COM CHAT** (Prioridade: ALTA)

#### Task 7.1: Adicionar Botão Produtos no MessageInput
**Arquivo:** `frontend/src/components/MessageInput/index.js`

**Descrição:**
- Adicionar botão/ícone para abrir seletor de produtos
- Verificar permissões do usuário
- Abrir ProductSelector ao clicar

**Critérios de Aceitação:**
- [ ] Botão adicionado
- [ ] Verificação de permissões funcionando
- [ ] ProductSelector abre ao clicar

**Estimativa:** 1h

---

#### Task 7.2: Integrar Envio de Produtos no Chat
**Arquivo:** `frontend/src/components/ProductSelector/index.js`

**Descrição:**
- Implementar envio de produto selecionado
- Chamar API para enviar produto via WhatsApp
- Fechar modal após envio
- Mostrar feedback de sucesso/erro

**Critérios de Aceitação:**
- [ ] Envio funcionando
- [ ] Modal fecha após envio
- [ ] Feedback funcionando
- [ ] Produto aparece no chat

**Estimativa:** 2h

---

#### Task 7.3: Implementar Envio de Múltiplos Produtos
**Arquivo:** `frontend/src/components/ProductSelector/index.js`

**Descrição:**
- Permitir seleção múltipla
- Implementar envio de múltiplos produtos
- Mostrar progresso (opcional)
- Feedback de sucesso/erro

**Critérios de Aceitação:**
- [ ] Seleção múltipla funcionando
- [ ] Envio múltiplo funcionando
- [ ] Feedback funcionando

**Estimativa:** 2h

---

### **FASE 8: FRONTEND - PEDIDOS** (Prioridade: MÉDIA)

#### Task 8.1: Criar Componente - OrderModal (Criar Pedido)
**Arquivo:** `frontend/src/components/OrderModal/index.js`

**Descrição:**
- Criar modal para criar pedido
- Seleção de produtos com quantidade
- Cálculo automático de total
- Campos: observações, desconto (opcional)
- Integração com API

**Critérios de Aceitação:**
- [ ] Modal criado
- [ ] Seleção de produtos funcionando
- [ ] Cálculo de total funcionando
- [ ] Integração com API funcionando

**Estimativa:** 4h

---

#### Task 8.2: Criar Página - Orders (Listagem)
**Arquivo:** `frontend/src/pages/Orders/index.js`

**Descrição:**
- Criar página de listagem de pedidos
- Tabela com: número, cliente, total, status, data
- Filtros: status, data, cliente
- Ações: ver detalhes, gerar cupom

**Critérios de Aceitação:**
- [ ] Página criada
- [ ] Listagem funcionando
- [ ] Filtros funcionando
- [ ] Ações funcionando

**Estimativa:** 3h

---

#### Task 8.3: Implementar Geração de Cupom Digital
**Arquivo:** `frontend/src/pages/Orders/index.js` ou componente separado

**Descrição:**
- Implementar botão para gerar cupom
- Chamar API para gerar cupom
- Mostrar preview do cupom (opcional)
- Enviar via WhatsApp

**Critérios de Aceitação:**
- [ ] Geração funcionando
- [ ] Preview funcionando (se implementado)
- [ ] Envio via WhatsApp funcionando

**Estimativa:** 2h

---

### **FASE 9: FRONTEND - MENU E NAVEGAÇÃO** (Prioridade: MÉDIA)

#### Task 9.1: Adicionar Seção Vendas no Menu Lateral
**Arquivo:** `frontend/src/layout/MainListItems.js`

**Descrição:**
- Adicionar seção "Vendas" no menu
- Submenu: Catálogo, Pedidos
- Ícones apropriados
- Verificar permissões do usuário

**Critérios de Aceitação:**
- [ ] Seção adicionada
- [ ] Submenu funcionando
- [ ] Ícones implementados
- [ ] Permissões verificadas

**Estimativa:** 1.5h

---

#### Task 9.2: Adicionar Rota Catalog
**Arquivo:** `frontend/src/routes/index.js`

**Descrição:**
- Adicionar rota /catalog
- Adicionar rota /orders
- Aplicar proteção de rota

**Critérios de Aceitação:**
- [ ] Rotas adicionadas
- [ ] Proteção funcionando
- [ ] Navegação funcionando

**Estimativa:** 0.5h

---

### **FASE 10: FRONTEND - PERMISSÕES** (Prioridade: MÉDIA)

#### Task 10.1: Adicionar Permissões no Frontend
**Arquivo:** `frontend/src/components/Can/index.js` (ou arquivo de permissões)

**Descrição:**
- Adicionar permissões para produtos e pedidos
- Aplicar nos componentes
- Ocultar/mostrar botões baseado em permissões

**Critérios de Aceitação:**
- [ ] Permissões definidas
- [ ] Aplicadas nos componentes
- [ ] Funcionando corretamente

**Estimativa:** 2h

---

### **FASE 11: TESTES E AJUSTES** (Prioridade: ALTA)

#### Task 11.1: Testes Backend - ProductCategory
**Descrição:**
- Testar CRUD completo de categorias
- Testar validações
- Testar relacionamentos
- Testar permissões

**Critérios de Aceitação:**
- [ ] Todos os testes passando
- [ ] Validações testadas
- [ ] Relacionamentos testados
- [ ] Permissões testadas

**Estimativa:** 2h

---

#### Task 11.2: Testes Backend - Products
**Descrição:**
- Testar CRUD completo de produtos
- Testar validações
- Testar relacionamentos
- Testar envio via WhatsApp
- Testar permissões

**Critérios de Aceitação:**
- [ ] Todos os testes passando
- [ ] Validações testadas
- [ ] Relacionamentos testados
- [ ] Envio testado
- [ ] Permissões testadas

**Estimativa:** 3h

---

#### Task 11.3: Testes Backend - Orders
**Descrição:**
- Testar criação de pedidos
- Testar validações
- Testar cálculo de totais
- Testar geração de cupom
- Testar permissões

**Critérios de Aceitação:**
- [ ] Todos os testes passando
- [ ] Validações testadas
- [ ] Cálculos testados
- [ ] Cupom testado
- [ ] Permissões testadas

**Estimativa:** 3h

---

#### Task 11.4: Testes Frontend - Integração
**Descrição:**
- Testar fluxo completo de cadastro de produto
- Testar envio de produto no chat
- Testar criação de pedido
- Testar geração de cupom
- Testar permissões

**Critérios de Aceitação:**
- [ ] Fluxos testados
- [ ] Integrações funcionando
- [ ] Permissões funcionando

**Estimativa:** 4h

---

#### Task 11.5: Ajustes e Correções
**Descrição:**
- Corrigir bugs encontrados
- Ajustar UI/UX
- Otimizar performance
- Melhorar feedbacks

**Critérios de Aceitação:**
- [ ] Bugs corrigidos
- [ ] UI/UX melhorada
- [ ] Performance otimizada

**Estimativa:** 4h

---

## 📊 RESUMO DE ESTIMATIVAS

### Por Fase:

| Fase | Tasks | Estimativa Total |
|------|-------|-----------------|
| Fase 1: Backend - Modelos | 8 tasks | 10h |
| Fase 2: Backend - Services | 19 tasks | 25h |
| Fase 3: Backend - Controllers e Rotas | 6 tasks | 11h |
| Fase 4: Backend - Permissões | 3 tasks | 3h |
| Fase 5: Frontend - Componentes Base | 5 tasks | 17h |
| Fase 6: Frontend - Integração API | 6 tasks | 11h |
| Fase 7: Frontend - Integração Chat | 3 tasks | 5h |
| Fase 8: Frontend - Pedidos | 3 tasks | 9h |
| Fase 9: Frontend - Menu | 2 tasks | 2h |
| Fase 10: Frontend - Permissões | 1 task | 2h |
| Fase 11: Testes e Ajustes | 5 tasks | 16h |

### **TOTAL GERAL: ~111 horas**

**Considerando:**
- 8 horas por dia de trabalho
- **Estimativa: 14 dias úteis (2.8 semanas)**

---

## 🎯 PRIORIZAÇÃO

### MVP (Minimum Viable Product) - ~70h
**Fases essenciais para funcionamento básico:**
- ✅ Fase 1: Modelos (10h)
- ✅ Fase 2: Services principais (15h) - exceto combos e analytics
- ✅ Fase 3: Controllers e Rotas (11h)
- ✅ Fase 5: Componentes Base (17h)
- ✅ Fase 6: Integração API (11h)
- ✅ Fase 7: Integração Chat (5h)
- ✅ Fase 9: Menu (2h)

### Fase 2 - Funcionalidades Completas - ~30h
- ✅ Fase 2: Services restantes (10h)
- ✅ Fase 4: Permissões (3h)
- ✅ Fase 8: Pedidos (9h)
- ✅ Fase 10: Permissões Frontend (2h)
- ✅ Fase 11: Testes (16h)

---

## 📝 OBSERVAÇÕES IMPORTANTES

1. **Imagens por Link:**
   - Não implementar upload de imagens
   - Validar URLs de imagens
   - Considerar placeholder se imagem inválida

2. **Estoque Opcional:**
   - Não implementar controle de estoque
   - Campo pode existir mas não será usado

3. **Permissões:**
   - Implementar controle de permissões desde o início
   - Testar com diferentes perfis de usuário

4. **Cupom Digital:**
   - Formato de texto formatado (não precisa ser imagem)
   - Pode evoluir para imagem depois

5. **Multi-tenant:**
   - Garantir isolamento de dados por empresa
   - Testar com múltiplas empresas

---

## ✅ CHECKLIST DE CONCLUSÃO

### Backend:
- [ ] Todas as migrations criadas e testadas
- [ ] Todos os models criados e testados
- [ ] Todos os services implementados
- [ ] Todos os controllers implementados
- [ ] Todas as rotas criadas e registradas
- [ ] Permissões implementadas
- [ ] Testes passando

### Frontend:
- [ ] Página de catálogo funcionando
- [ ] CRUD de produtos funcionando
- [ ] CRUD de categorias funcionando
- [ ] Integração com chat funcionando
- [ ] Envio de produtos funcionando
- [ ] Criação de pedidos funcionando
- [ ] Geração de cupom funcionando
- [ ] Menu atualizado
- [ ] Permissões funcionando
- [ ] Testes passando

---

**Data de Criação:** 2025-01-30  
**Status:** Plano completo - Pronto para execução

