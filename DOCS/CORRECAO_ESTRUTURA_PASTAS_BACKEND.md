# Correção da Estrutura de Pastas do Backend

## Problema Identificado

### Sintoma
Após atualização do sistema, as mídias (fotos de contatos, imagens enviadas no chat, etc.) pararam de ser exibidas, retornando erro **404 Not Found**.

### Causa Raiz
A estrutura de pastas do backend está incorreta após a compilação do TypeScript:

| Esperado | Atual (incorreto) |
|----------|-------------------|
| `/backend/public` | `/backend/dist/backend/public` |
| `/backend/private` | `/backend/dist/backend/private` |

O código em `upload.js` resolve o caminho assim:
```javascript
const publicFolder = path_1.default.resolve(__dirname, "..", "..", "public");
// __dirname = /backend/dist/backend/src/config
// Resultado: /backend/dist/backend/public
```

Mas os volumes Docker estão montados em:
```yaml
volumes:
  - backend_public:/backend/public
  - backend_private:/backend/private
```

### Por que isso aconteceu?
Provavelmente o `tsconfig.json` está configurado de forma que replica a estrutura de pastas do `src` dentro de `dist`, criando `/backend/dist/backend/src/...` ao invés de `/backend/dist/src/...`.

---

## Solução Temporária (Implementada no Instalador)

Foi implementada uma solução via **symlinks** que redireciona os caminhos:

```bash
ln -s /backend/public /backend/dist/backend/public
ln -s /backend/private /backend/dist/backend/private
```

### O que foi adicionado no instalador (`install.sh`):

#### 1. Nova função `fix_backend_media_paths()`
```bash
fix_backend_media_paths() {
  # Cria symlinks para compatibilidade:
  # /backend/dist/backend/public -> /backend/public
  # /backend/dist/backend/private -> /backend/private
  
  # Aguarda backend estar rodando
  # Verifica se symlinks já existem
  # Se não existem, cria os symlinks
}
```

#### 2. Chamada após docker compose up
A função é chamada automaticamente após os containers subirem.

#### 3. Serviço systemd atualizado
Adicionado `ExecStartPost` para criar os symlinks após reinício do container:
```ini
ExecStartPost=/bin/bash -c 'sleep 5; docker exec backend sh -c "..."'
```

---

## Solução Definitiva (A ser implementada no código fonte)

### Opção A: Ajustar o tsconfig.json

O problema provavelmente está na configuração do TypeScript. Verifique o arquivo `tsconfig.json` do backend:

```json
{
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist",
    // ...
  }
}
```

**Problema comum:** Se `rootDir` estiver como `"."` ao invés de `"./src"`, o TypeScript replica toda a estrutura de pastas.

**Correção sugerida:**
```json
{
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist",
    // ...
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Opção B: Ajustar o upload.ts

Se preferir não mexer no tsconfig, pode ajustar o arquivo `src/config/upload.ts`:

**Código atual (problemático):**
```typescript
const publicFolder = path.resolve(__dirname, "..", "..", "public");
```

**Código corrigido:**
```typescript
const publicFolder = path.resolve("/backend", "public");
// ou
const publicFolder = process.env.PUBLIC_FOLDER || path.resolve("/backend", "public");
```

### Opção C: Usar variável de ambiente

Adicionar variável de ambiente no `docker-compose.yml`:
```yaml
backend:
  environment:
    - PUBLIC_FOLDER=/backend/public
    - PRIVATE_FOLDER=/backend/private
```

E no código:
```typescript
const publicFolder = process.env.PUBLIC_FOLDER || path.resolve(__dirname, "..", "..", "public");
```

---

## Arquivos a verificar/alterar

1. **`backend/tsconfig.json`** - Verificar `rootDir` e `outDir`
2. **`backend/src/config/upload.ts`** - Caminho do `publicFolder`
3. **`docker-compose.yml`** - Volumes montados

---

## Comandos úteis para diagnóstico

```bash
# Verificar onde o código procura os arquivos
docker exec backend cat /backend/dist/backend/src/config/upload.js | grep publicFolder

# Verificar estrutura atual
docker exec backend ls -la /backend/dist/

# Verificar se symlinks existem
docker exec backend ls -la /backend/dist/backend/ | grep -E "public|private"

# Testar acesso a uma mídia
curl -I "https://SEU_BACKEND_URL/public/company1/ARQUIVO.jpeg"
```

---

## Passos para implementar a solução definitiva

1. Clone o repositório do backend em ambiente de desenvolvimento
2. Faça as alterações no `tsconfig.json` ou `upload.ts`
3. Compile e teste localmente
4. Verifique se a estrutura de `dist` está correta: `/backend/dist/src/...` (sem `backend` duplicado)
5. Faça commit e push
6. Rebuilde a imagem Docker
7. Teste em ambiente de staging antes de produção

---

## Após implementar a solução definitiva

O instalador pode ser simplificado removendo:
1. A função `fix_backend_media_paths()` 
2. A chamada a ela em `docker_compose_up()`
3. O `ExecStartPost` no serviço systemd

Ou pode deixar como está - a função verifica se o symlink é necessário antes de criar, então não causará problemas.

---

## Referências

- Arquivo do instalador: `/root/helpchatsv2-instalador/install.sh`
- Função adicionada: `fix_backend_media_paths()` (linha ~1738)
- Serviço systemd: `/etc/systemd/system/helpchatsv2.service`

