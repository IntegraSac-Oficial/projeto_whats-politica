# Análise do Sistema de Storage - Migração para MinIO/S3

## 📋 Resumo Executivo

Este documento apresenta uma análise detalhada do sistema de armazenamento atual do HelpchatsV2 e avalia a viabilidade de migração para um sistema baseado em S3 (MinIO).

---

## 🔍 1. ANÁLISE DO SISTEMA ATUAL

### 1.1 Estrutura de Armazenamento Local

O sistema atual utiliza armazenamento em sistema de arquivos local com a seguinte estrutura:

```
backend/
└── public/
    ├── company{companyId}/          # Arquivos por empresa
    │   ├── [arquivos de mídia]     # Mídias de mensagens
    │   ├── user/                    # Fotos de perfil de usuários
    │   ├── quickMessage/            # Mídias de mensagens rápidas
    │   ├── schedules/               # Mídias de agendamentos
    │   └── contacts/                # Fotos de contatos
    ├── announcements/               # Anúncios globais
    └── schedules/                   # Agendamentos (legado)
```

### 1.2 Pontos de Salvamento de Arquivos

#### 1.2.1 Mídias de Mensagens (WhatsApp/Telegram/Facebook)

**Localização:** `backend/src/services/WbotServices/wbotMessageListener.ts`

**Fluxo:**
1. Mensagem com mídia recebida via WhatsApp/Telegram/Facebook
2. Função `downloadMedia()` baixa o arquivo do provedor
3. Função `verifyMediaMessage()` processa e salva:
   - Verifica quota de disco (`CheckDiskQuotaService`)
   - Cria pasta `public/company{companyId}` se não existir
   - Salva arquivo usando `writeFileAsync()` com encoding base64
   - Converte áudios (mpeg/ogg → mp3) usando ffmpeg
   - Salva apenas o nome do arquivo no banco (`mediaUrl: media.filename`)

**Código relevante:**
```1770:1814:helpchatsV2-production/helpchatsV2-production/backend/src/services/WbotServices/wbotMessageListener.ts
    try {
      const folder = path.resolve(
        __dirname,
        "..",
        "..",
        "..",
        "public",
        `company${companyId}`
      );

      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        fs.chmodSync(folder, 0o777);
      }

      await writeFileAsync(
        join(folder, media.filename),
        media.data.toString("base64"),
        "base64"
      ).then(() => {
        if (media.mimetype.includes("audio")) {
          const inputFile = path.join(folder, media.filename);
          let outputFile: string;

          if (inputFile.endsWith(".mpeg")) {
            outputFile = inputFile.replace(".mpeg", ".mp3");
          } else if (inputFile.endsWith(".ogg")) {
            outputFile = inputFile.replace(".ogg", ".mp3");
          } else {
            return;
          }

          return new Promise<void>((resolve, reject) => {
            ffmpeg(inputFile)
              .toFormat("mp3")
              .save(outputFile)
              .on("end", () => {
                resolve();
              })
              .on("error", (err: any) => {
                reject(err);
              });
          });
        }
      });
```

#### 1.2.2 Uploads via API (Multer)

**Localização:** `backend/src/config/upload.ts`

**Fluxo:**
- Utiliza `multer.diskStorage()` para salvar arquivos
- Lógica de pastas baseada em `typeArch`:
  - `announcements` → `public/announcements/`
  - `logo` → `public/`
  - `schedules` → `public/company{companyId}/schedules/`
  - Outros tipos → `public/company{companyId}/{typeArch}/{fileId}/`
  - Padrão → `public/company{companyId}/`

**Tipos de upload:**
- Fotos de perfil de usuários
- Logos de empresas
- Mídias de mensagens rápidas
- Mídias de agendamentos
- Anúncios
- Anexos diversos

#### 1.2.3 Envio de Mídias

**Localização:** `backend/src/services/WbotServices/SendWhatsAppMedia.ts`

**Fluxo:**
- Lê arquivo do sistema de arquivos local
- Converte áudios se necessário (usando ffmpeg)
- Envia via WhatsApp/Telegram/Facebook
- **Importante:** O arquivo é lido diretamente do disco antes do envio

### 1.3 Serviço de Arquivos Estáticos

**Localização:** `backend/src/app.ts`

```48:48:helpchatsV2-production/helpchatsV2-production/backend/src/app.ts
app.use("/public", express.static(uploadConfig.directory));
```

- Express serve arquivos estáticos da pasta `public/`
- URLs geradas: `${BACKEND_URL}/public/company{companyId}/{filename}`
- Model `Message` gera URLs automaticamente no getter `mediaUrl`

### 1.4 Sistema de Quota de Disco

**Localização:** 
- `backend/src/services/CompanyService/CheckDiskQuotaService.ts`
- `backend/src/services/CompanyService/GetDiskUsageService.ts`

**Funcionalidades:**
- Verifica quota antes de salvar mídias recebidas
- Calcula uso de disco por empresa (recursivamente na pasta `company{companyId}`)
- Cache de 6 horas para otimização
- Bloqueia uploads quando quota excedida

**Limitações atuais:**
- Cálculo baseado em sistema de arquivos local
- Não considera arquivos em S3
- Performance degrada com muitos arquivos

---

## 2. ✅ VIABILIDADE DA MIGRAÇÃO PARA MINIO/S3

### 2.1 É Possível?

**SIM, totalmente viável.** A migração é possível pelos seguintes motivos:

1. **Abstração clara:** O sistema já usa caminhos relativos (`media.filename`) no banco
2. **Pontos de salvamento identificados:** Poucos pontos principais de salvamento
3. **Compatibilidade S3:** MinIO é compatível com API S3, facilitando migração futura
4. **Sem dependências críticas:** Não há dependências de sistema de arquivos que impeçam migração

### 2.2 Nível de Dificuldade

**MÉDIO a ALTO** (6/10)

#### Fatores que facilitam:
- ✅ Estrutura de pastas bem definida
- ✅ Uso de caminhos relativos no banco
- ✅ Abstração via configuração (`uploadConfig`)
- ✅ Modelos Sequelize com getters para URLs

#### Fatores que complicam:
- ⚠️ Múltiplos pontos de salvamento (mensagens, uploads, conversões)
- ⚠️ Processamento de áudio (ffmpeg) requer arquivo temporário
- ⚠️ Sistema de quota baseado em sistema de arquivos
- ⚠️ URLs geradas dinamicamente em vários lugares
- ⚠️ Frontend espera URLs específicas (`/public/...`)

### 2.3 Pontos Críticos de Mudança

#### 2.3.1 Salvamento de Mídias Recebidas
- **Arquivo:** `wbotMessageListener.ts` → `verifyMediaMessage()`
- **Mudança:** Substituir `writeFileAsync()` por upload para MinIO
- **Complexidade:** MÉDIA
- **Impacto:** ALTO (afeta todas as mídias recebidas)

#### 2.3.2 Uploads via Multer
- **Arquivo:** `config/upload.ts`
- **Mudança:** Substituir `multer.diskStorage()` por `multer.memoryStorage()` + upload MinIO
- **Complexidade:** MÉDIA
- **Impacto:** ALTO (afeta todos os uploads via API)

#### 2.3.3 Leitura de Arquivos para Envio
- **Arquivo:** `SendWhatsAppMedia.ts`
- **Mudança:** Baixar do MinIO antes de enviar (ou usar streaming)
- **Complexidade:** BAIXA a MÉDIA
- **Impacto:** MÉDIO

#### 2.3.4 Conversão de Áudio (ffmpeg)
- **Arquivo:** `wbotMessageListener.ts` e `SendWhatsAppMedia.ts`
- **Mudança:** 
  - Baixar do MinIO → processar localmente → re-upload
  - OU usar serviço de processamento de mídia
- **Complexidade:** ALTA
- **Impacto:** MÉDIO (apenas áudios)

#### 2.3.5 Serviço de Arquivos Estáticos
- **Arquivo:** `app.ts`
- **Mudança:** 
  - Remover `express.static`
  - Criar rota proxy para MinIO
  - OU usar presigned URLs
- **Complexidade:** MÉDIA
- **Impacto:** ALTO (afeta acesso a todos os arquivos)

#### 2.3.6 Sistema de Quota
- **Arquivo:** `GetDiskUsageService.ts`
- **Mudança:** 
  - Usar API MinIO para calcular tamanho
  - OU manter contador no banco
- **Complexidade:** MÉDIA
- **Impacto:** MÉDIO

#### 2.3.7 Geração de URLs
- **Arquivos:** Modelos (`Message.ts`, `Contact.ts`, etc.)
- **Mudança:** 
  - Gerar URLs MinIO (presigned ou públicas)
  - Manter compatibilidade com URLs antigas
- **Complexidade:** BAIXA a MÉDIA
- **Impacto:** ALTO (afeta frontend)

---

## 3. ⚠️ EFEITOS NEGATIVOS E DESAFIOS

### 3.1 Performance

**Potenciais impactos:**
- ⚠️ **Latência de rede:** Acesso a arquivos via rede (mesmo local) pode ser mais lento
- ⚠️ **Upload/Download:** Processo de conversão de áudio requer download → processar → upload
- ✅ **Escalabilidade:** Melhor distribuição de carga em múltiplos servidores

**Mitigações:**
- Usar MinIO local (mesma máquina/rede) para reduzir latência
- Cache de arquivos frequentemente acessados
- Streaming direto quando possível

### 3.2 Complexidade Operacional

**Aumentos:**
- ⚠️ **Infraestrutura:** Necessário gerenciar MinIO (backup, monitoramento, alta disponibilidade)
- ⚠️ **Configuração:** Variáveis de ambiente adicionais (endpoint, credenciais, bucket)
- ⚠️ **Debugging:** Mais difícil debugar problemas de acesso a arquivos

**Mitigações:**
- Usar Docker Compose para facilitar deploy
- Documentação clara de configuração
- Logs detalhados de operações S3

### 3.3 Migração de Dados Existentes

**Desafios:**
- ⚠️ **Volume:** Pode haver muitos arquivos para migrar
- ⚠️ **Downtime:** Migração pode requerer parada do sistema
- ⚠️ **Integridade:** Garantir que todos os arquivos foram migrados

**Soluções:**
- Script de migração incremental
- Migração em background durante operação normal
- Validação de integridade pós-migração

### 3.4 Compatibilidade com Código Existente

**Pontos de atenção:**
- ⚠️ **Frontend:** Espera URLs no formato `/public/...`
- ⚠️ **Conversões:** ffmpeg precisa de arquivo local
- ⚠️ **Quota:** Sistema atual calcula tamanho de diretório

**Soluções:**
- Manter rota proxy `/public/...` que redireciona para MinIO
- Usar arquivos temporários para conversões
- Adaptar cálculo de quota para usar API MinIO

### 3.5 Custos (se usar S3 Cloud)

**Considerações:**
- 💰 **Storage:** Custo por GB armazenado
- 💰 **Transfer:** Custo de upload/download
- 💰 **Requests:** Custo por requisição (GET/PUT)

**Vantagens MinIO:**
- ✅ Sem custos de cloud (self-hosted)
- ✅ Controle total sobre dados
- ✅ Sem limites de transferência

---

## 4. 📊 COMPARAÇÃO: SISTEMA ATUAL vs MINIO/S3

| Aspecto | Sistema Atual (Local) | MinIO/S3 |
|---------|----------------------|----------|
| **Escalabilidade** | ❌ Limitada ao disco do servidor | ✅ Escalável horizontalmente |
| **Backup** | ⚠️ Manual/scriptado | ✅ Integrado (versionamento) |
| **Alta Disponibilidade** | ❌ Single point of failure | ✅ Replicação/distribuição |
| **Performance Local** | ✅ Muito rápida | ⚠️ Depende de rede |
| **Custo** | ✅ Baixo (disco local) | ⚠️ MinIO: baixo, S3 Cloud: variável |
| **Manutenção** | ✅ Simples | ⚠️ Requer gerenciamento |
| **Migração** | N/A | ⚠️ Requer esforço |
| **Compatibilidade Multi-servidor** | ❌ Problemas de sincronização | ✅ Nativo |
| **Quota por Empresa** | ✅ Implementado | ⚠️ Requer adaptação |

---

## 5. 🎯 RECOMENDAÇÕES

### 5.1 Estratégia de Migração Recomendada

**Fase 1: Preparação (1-2 semanas)**
1. Instalar e configurar MinIO
2. Criar abstração de storage (interface)
3. Implementar serviço de storage com suporte a ambos (local + MinIO)
4. Testes unitários

**Fase 2: Implementação Paralela (2-3 semanas)**
1. Implementar salvamento em MinIO mantendo local como fallback
2. Adaptar leitura de arquivos
3. Adaptar sistema de quota
4. Criar rota proxy para compatibilidade

**Fase 3: Migração de Dados (1-2 semanas)**
1. Script de migração incremental
2. Validação de integridade
3. Monitoramento durante migração

**Fase 4: Transição Completa (1 semana)**
1. Desabilitar salvamento local
2. Remover código legado
3. Otimizações finais

### 5.2 Decisões Técnicas Importantes

#### 5.2.1 Estrutura de Buckets
- **Opção A:** Um bucket por empresa (`company-{id}`)
  - ✅ Isolamento total
  - ✅ Fácil gerenciamento de permissões
  - ⚠️ Muitos buckets (se muitas empresas)

- **Opção B:** Um bucket único com prefixos (`company{id}/`)
  - ✅ Menos buckets
  - ✅ Mais simples de gerenciar
  - ⚠️ Menos isolamento

**Recomendação:** Opção B (prefixos) para simplicidade

#### 5.2.2 URLs de Acesso
- **Opção A:** Presigned URLs (temporárias, seguras)
  - ✅ Segurança
  - ⚠️ Complexidade
  - ⚠️ Performance (geração)

- **Opção B:** URLs públicas (permanentes)
  - ✅ Simplicidade
  - ✅ Performance
  - ⚠️ Menos segurança

**Recomendação:** Opção B inicialmente, migrar para A se necessário

#### 5.2.3 Processamento de Áudio
- **Opção A:** Download → processar → upload
  - ✅ Simples
  - ⚠️ Latência adicional

- **Opção B:** Serviço de processamento dedicado
  - ✅ Melhor performance
  - ⚠️ Mais complexo

**Recomendação:** Opção A inicialmente

### 5.3 Pontos de Atenção Especiais

1. **Conversões de áudio:** Manter arquivo temporário local durante processamento
2. **Quota:** Implementar contador no banco ou usar API MinIO
3. **URLs antigas:** Manter compatibilidade com URLs existentes no banco
4. **Frontend:** Pode precisar de ajustes se mudar formato de URLs
5. **Backup:** Implementar estratégia de backup do MinIO
6. **Monitoramento:** Adicionar métricas de uso do MinIO

---

## 6. 📝 CONCLUSÃO

### 6.1 Viabilidade Final

**✅ VIÁVEL** - A migração é tecnicamente viável e recomendada para:
- Sistemas com múltiplos servidores
- Necessidade de escalabilidade
- Melhor gerenciamento de backup
- Preparação para cloud

### 6.2 Esforço Estimado

- **Desenvolvimento:** 4-6 semanas (1 desenvolvedor)
- **Testes:** 1-2 semanas
- **Migração de dados:** 1-2 semanas (depende do volume)
- **Total:** 6-10 semanas

### 6.3 Riscos

- **BAIXO:** Risco técnico (tecnologia madura)
- **MÉDIO:** Risco de migração (volume de dados)
- **BAIXO:** Risco de downtime (pode ser incremental)

### 6.4 Próximos Passos (se aprovar)

1. ✅ Definir estrutura de buckets e nomenclatura
2. ✅ Escolher biblioteca S3 (aws-sdk ou minio-js)
3. ✅ Criar interface de abstração de storage
4. ✅ Implementar serviço de storage
5. ✅ Adaptar pontos de salvamento
6. ✅ Adaptar pontos de leitura
7. ✅ Criar rota proxy para compatibilidade
8. ✅ Adaptar sistema de quota
9. ✅ Script de migração
10. ✅ Testes e validação

---

## 7. 📚 REFERÊNCIAS TÉCNICAS

### Arquivos Principais Analisados

1. `backend/src/services/WbotServices/wbotMessageListener.ts` - Salvamento de mídias recebidas
2. `backend/src/config/upload.ts` - Configuração de uploads (Multer)
3. `backend/src/services/WbotServices/SendWhatsAppMedia.ts` - Envio de mídias
4. `backend/src/services/CompanyService/GetDiskUsageService.ts` - Cálculo de quota
5. `backend/src/services/CompanyService/CheckDiskQuotaService.ts` - Verificação de quota
6. `backend/src/app.ts` - Serviço de arquivos estáticos
7. `backend/src/models/Message.ts` - Model com getter de URL

### Bibliotecas Recomendadas

- **MinIO Client JS:** `minio` (npm)
- **AWS SDK (compatível S3):** `@aws-sdk/client-s3` (npm)
- **Multer Memory Storage:** `multer` (já usado)

---

**Documento gerado em:** {{ data atual }}  
**Versão:** 1.0  
**Autor:** Análise Automatizada do Sistema

