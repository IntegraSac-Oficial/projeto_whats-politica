# 🔐 Guia: Token GHCR para Instalação

## 🎯 Para Imagens Privadas no GHCR

Como você configurou as imagens como **privadas**, o instalador precisa de autenticação para baixá-las.

---

## 📋 Passo a Passo

### 1. Criar Personal Access Token (PAT)

1. **Acesse:** `https://github.com/settings/tokens`
2. **Clique em:** `Generate new token` → `Generate new token (classic)`
3. **Configure:**
   - **Note:** `GHCR HelpChatsV2 - Instalação`
   - **Expiration:** 
     - `90 days` (recomendado para instalações)
     - OU `No expiration` (se preferir)
   - **Scopes:** Marque:
     - ✅ `read:packages` (obrigatório - para baixar imagens)
     - ✅ `write:packages` (opcional - se precisar fazer push depois)
4. **Clique em:** `Generate token`
5. **COPIE O TOKEN AGORA!** (não será exibido novamente)
6. **Guarde em local seguro**

---

### 2. Usar no Instalador

Quando o instalador perguntar:

**Usuário do GitHub para LOGIN no GHCR:**
- Digite: `arlyaraujo` (seu usuário pessoal)
- OU: `helpchatsv2` (se o token foi criado com a organização)

**Token de Acesso Pessoal (PAT):**
- Cole o token que você copiou
- **NÃO use sua senha do GitHub!**
- Use o token que você acabou de criar

---

## 🔍 Verificar Qual Usuário Usar

**Se o token foi criado:**
- **No seu usuário pessoal (`arlyaraujo`):** Use `arlyaraujo`
- **Na organização (`helpchatsv2`):** Use `helpchatsv2` ou `arlyaraujo` (depende das permissões)

**Recomendação:** Use `arlyaraujo` (seu usuário pessoal) - geralmente funciona para ambos.

---

## ✅ Testar Token (Opcional)

Antes de usar no instalador, você pode testar:

```bash
# No servidor/container
echo "SEU_TOKEN_AQUI" | docker login ghcr.io -u arlyaraujo --password-stdin

# Deve retornar: "Login Succeeded"
```

Se funcionar, o token está correto!

---

## 🚨 Problemas Comuns

### Erro: "unauthorized: authentication required"
- **Causa:** Token inválido ou sem escopo `read:packages`
- **Solução:** Crie um novo token com o escopo correto

### Erro: "denied: permission denied"
- **Causa:** Token não tem acesso ao repositório/pacote
- **Solução:** Verifique se você tem acesso ao repositório `helpchatsv2/helpchatsV2`

### Erro: "username or password incorrect"
- **Causa:** Usuário errado ou token inválido
- **Solução:** 
  - Use o usuário correto (`arlyaraujo`)
  - Verifique se copiou o token completo (sem espaços)

---

## 📝 Resumo Rápido

```
Usuário: arlyaraujo
Senha: [Cole o Personal Access Token aqui]
```

**Token precisa ter escopo:** `read:packages`

---

## 🔄 Se Preferir Tornar Imagens Públicas

Se quiser facilitar a instalação (sem precisar de token):

1. Acesse: `https://github.com/helpchatsv2?tab=packages`
2. Para cada pacote (backend, frontend, whatsmeow-service):
   - Clique no pacote
   - Vá em: `Package settings` → `Danger Zone`
   - Clique em: `Change visibility` → `Public`

**Vantagem:** Instalação mais fácil (sem token)
**Desvantagem:** Qualquer um pode baixar as imagens

---

**Use o token como senha quando o instalador pedir! 🔐**

