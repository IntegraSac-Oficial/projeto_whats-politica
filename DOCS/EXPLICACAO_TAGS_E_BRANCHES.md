# 📋 Explicação: Tags Docker e Branches GitHub

## 🎯 Como Funciona Agora

### Branches e Tags

| Branch GitHub | Tag Docker Gerada | Quando Usar |
|---------------|-------------------|-------------|
| `main` | `latest` | ✅ **Produção** (branch principal) |
| `production` | `latest` | Produção (branch alternativa) |
| `develop` | `develop` | Desenvolvimento/Testes |

---

## 🔄 O Que Foi Ajustado

### Antes:
- Workflows só aceitavam: `develop` e `production`
- Branch `main` não gerava imagens

### Agora:
- ✅ Workflows aceitam: `main`, `develop` e `production`
- ✅ Branch `main` gera tag `latest` (produção)
- ✅ Branch `develop` gera tag `develop`
- ✅ Branch `production` gera tag `latest`

---

## 📦 Estrutura de Imagens no GHCR

Após fazer push na branch `main`:

```
ghcr.io/helpchatsv2/helpchatsV2/backend:latest
ghcr.io/helpchatsv2/helpchatsV2/frontend:latest
ghcr.io/helpchatsv2/helpchatsV2/whatsmeow-service:latest
```

Após fazer push na branch `develop`:

```
ghcr.io/helpchatsv2/helpchatsV2/backend:develop
ghcr.io/helpchatsv2/helpchatsV2/frontend:develop
ghcr.io/helpchatsV2/helpchatsV2/whatsmeow-service:develop
```

---

## 🚀 No Instalador

Quando o instalador perguntar:

**"Selecione o ambiente para as imagens Docker:"**

1. **Produção (tag: latest)** ← Use esta opção
   - Baixa imagens com tag `latest`
   - Funciona com branch `main` ou `production`

2. **Desenvolvimento (tag: develop)**
   - Baixa imagens com tag `develop`
   - Funciona com branch `develop`

---

## ✅ Resumo

**Para instalação em produção:**
- Selecione: **"1) Produção (tag: latest)"**
- O instalador vai baixar: `ghcr.io/helpchatsv2/helpchatsV2/*:latest`
- Essas imagens são geradas quando você faz push na branch `main`

**Não precisa criar branch `production`!** A branch `main` já gera as imagens de produção.

---

## 🔍 Verificar se as Imagens Existem

Após fazer push na branch `main`, verifique:

1. Acesse: `https://github.com/helpchatsv2?tab=packages`
2. Procure pelos pacotes:
   - `helpchatsV2/backend`
   - `helpchatsV2/frontend`
   - `helpchatsV2/whatsmeow-service`
3. Verifique se têm a tag `latest`

---

**Tudo configurado! Use "Produção (tag: latest)" no instalador! ✅**

