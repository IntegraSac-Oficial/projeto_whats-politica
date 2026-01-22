# 🚫 GUIA: TEMPLATES REJEITADOS - COMO RESOLVER

**Data:** 21 de Janeiro de 2025

---

## 📋 MOTIVOS COMUNS DE REJEIÇÃO

### 1. **Formato de Variáveis Incorreto** ❌

**Problema:**
- Variáveis devem estar no formato `{{1}}`, `{{2}}`, `{{3}}` (sequenciais)
- Não pode pular números (ex: `{{1}}` e `{{3}}` sem `{{2}}`)
- Não pode começar ou terminar o texto com variável
- Não pode ter duas variáveis seguidas sem texto entre elas

**Exemplos ERRADOS:**
```
❌ {{1}} Olá, bem-vindo!
❌ Olá {{1}}, seu código é {{2}}{{3}}
❌ Olá {{1}} e {{3}} (pulou o {{2}})
```

**Exemplos CORRETOS:**
```
✅ Olá {{1}}, bem-vindo ao nosso sistema!
✅ Seu código é {{1}} e sua senha é {{2}}
✅ Olá {{1}}, seu pedido #{{2}} foi confirmado em {{3}}
```

---

### 2. **Violação de Políticas de Conteúdo** ❌

**Problemas:**
- Pedir dados sensíveis (CPF completo, cartão de crédito, senha)
- Linguagem abusiva, ameaçadora ou ofensiva
- Conteúdo muito promocional em categoria UTILITY
- Links encurtados (bit.ly, tinyurl) ou links diretos (wa.me)

**Exemplos ERRADOS:**
```
❌ Envie seu CPF completo: {{1}}
❌ Clique aqui: bit.ly/xyz123
❌ COMPRE AGORA! 50% OFF! (em categoria UTILITY)
```

**Exemplos CORRETOS:**
```
✅ Seu código de verificação é: {{1}}
✅ Acesse: https://www.seudominio.com/pedido/{{1}}
✅ Seu pedido #{{1}} foi confirmado (categoria UTILITY)
```

---

### 3. **Categoria Incorreta** ❌

**Problema:**
- Template promocional em categoria UTILITY
- Template transacional em categoria MARKETING
- Idioma não corresponde ao conteúdo

**Regras:**
- **UTILITY**: Mensagens transacionais (confirmações, notificações, códigos)
- **MARKETING**: Promoções, ofertas, campanhas
- **AUTHENTICATION**: Códigos de verificação, autenticação

**Exemplos:**
```
✅ UTILITY: "Seu pedido #{{1}} foi confirmado"
✅ MARKETING: "Oferta especial! 50% OFF em {{1}}"
✅ AUTHENTICATION: "Seu código de verificação é: {{1}}"
```

---

### 4. **Formatação e Caracteres Especiais** ❌

**Problemas:**
- Muitos emojis
- Espaços/tabulações excessivas
- Caracteres especiais não suportados
- URLs malformadas

**Exemplos ERRADOS:**
```
❌ 🎉🎊🎈 Olá {{1}}! 🎁🎀🎂
❌ Olá     {{1}}     bem-vindo
❌ Acesse: wa.me/123456789
```

**Exemplos CORRETOS:**
```
✅ Olá {{1}}, bem-vindo! 🎉
✅ Seu código é: {{1}}
✅ Acesse: https://www.seudominio.com
```

---

### 5. **Template Duplicado** ❌

**Problema:**
- Corpo ou rodapé idêntico a outro template já aprovado
- Nome muito similar a template existente

**Solução:**
- Modificar pelo menos uma parte do texto
- Usar nome único e descritivo

---

## ✅ CHECKLIST ANTES DE CRIAR TEMPLATE

### Nome do Template
- [ ] Apenas letras minúsculas, números e underscore
- [ ] Sem espaços ou caracteres especiais
- [ ] Único na WABA
- [ ] Descritivo (ex: `pedido_confirmacao_v1`)

### Body (Obrigatório)
- [ ] Texto claro e objetivo
- [ ] Variáveis no formato `{{1}}`, `{{2}}`, etc. (sequenciais)
- [ ] Não começa nem termina com variável
- [ ] Não tem duas variáveis seguidas
- [ ] Máximo ~550 caracteres
- [ ] Sem links encurtados
- [ ] Sem pedidos de dados sensíveis

### Categoria
- [ ] UTILITY: Para mensagens transacionais
- [ ] MARKETING: Para promoções e ofertas
- [ ] AUTHENTICATION: Para códigos de verificação

### Idioma
- [ ] Corresponde ao conteúdo do template
- [ ] pt_BR para português brasileiro
- [ ] en_US para inglês americano

### Footer (Opcional)
- [ ] Máximo 60 caracteres
- [ ] Texto informativo (ex: "Obrigado por usar nosso serviço")

### Botões (Opcional)
- [ ] Máximo 3 botões
- [ ] Texto de cada botão: máximo 20 caracteres
- [ ] URLs completas (não encurtadas)

---

## 🔍 COMO VER O MOTIVO DA REJEIÇÃO

### No Sistema (Após Atualização)
1. Abra o modal WhatsApp
2. Vá na aba "Templates Meta"
3. Clique em "Carregar Templates"
4. Templates rejeitados mostrarão o motivo em vermelho

### No Facebook Developer Console
1. Acesse: https://developers.facebook.com/
2. Vá em: Seu App → WhatsApp → Message Templates
3. Clique no template rejeitado
4. Veja a seção "Quality" ou "Rejection Reason"

---

## 🛠️ COMO CORRIGIR TEMPLATE REJEITADO

### Passo 1: Entender o Motivo
- Leia o motivo de rejeição
- Identifique qual regra foi violada

### Passo 2: Corrigir o Template
- Ajuste o texto conforme as regras
- Verifique variáveis, categoria, idioma
- Remova conteúdo problemático

### Passo 3: Criar Novo Template
- **NÃO é possível editar templates rejeitados**
- Crie um novo template com as correções
- Use um nome diferente (ex: `template_v2`)

### Passo 4: Aguardar Aprovação
- Templates UTILITY: 1-24 horas
- Templates MARKETING: 24-48 horas
- Templates AUTHENTICATION: 1-12 horas

---

## 📝 EXEMPLOS DE TEMPLATES APROVADOS

### Template UTILITY - Confirmação de Pedido
```
Nome: pedido_confirmacao_v1
Categoria: UTILITY
Idioma: pt_BR

Body:
Olá {{1}}, seu pedido #{{2}} foi confirmado e será entregue em até {{3}} dias úteis.

Footer:
Obrigado por comprar conosco!
```

### Template MARKETING - Oferta Especial
```
Nome: oferta_especial_v1
Categoria: MARKETING
Idioma: pt_BR

Body:
Olá {{1}}! Temos uma oferta especial para você: {{2}} com {{3}}% de desconto. Válido até {{4}}.

Footer:
Não perca esta oportunidade!
```

### Template AUTHENTICATION - Código de Verificação
```
Nome: codigo_verificacao_v1
Categoria: AUTHENTICATION
Idioma: pt_BR

Body:
Seu código de verificação é: {{1}}. Válido por 5 minutos. Não compartilhe este código.
```

---

## ⚠️ DICAS IMPORTANTES

1. **Sempre teste o template antes de criar**
   - Verifique se as variáveis estão corretas
   - Confirme que o texto está claro

2. **Use nomes descritivos**
   - `pedido_confirmacao_v1` é melhor que `template1`
   - Facilita identificar o propósito

3. **Mantenha templates simples**
   - Evite textos muito longos
   - Use linguagem clara e direta

4. **Categoria correta é essencial**
   - MARKETING tem regras mais restritivas
   - UTILITY é mais fácil de aprovar

5. **Aguarde a aprovação antes de usar**
   - Não tente usar template PENDING
   - Verifique o status antes de enviar

---

## 📞 PRECISA DE AJUDA?

Se mesmo seguindo este guia seus templates continuam sendo rejeitados:

1. **Verifique o motivo específico** no Facebook Developer Console
2. **Compare com templates aprovados** similares
3. **Consulte a documentação oficial**: https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates
4. **Entre em contato com o suporte da Meta** se necessário

---

**Última atualização:** 21 de Janeiro de 2025


