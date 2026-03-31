# 📍 Script de Geocodificação de Contatos Existentes

## Objetivo

Este script processa todos os contatos existentes no banco de dados que possuem endereço (CEP, rua, bairro ou cidade) mas não possuem coordenadas geográficas (latitude/longitude).

## Como Usar

### 1. Pré-requisitos

Certifique-se de que:
- Node.js está instalado
- As variáveis de ambiente do banco de dados estão configuradas no `.env`
- O backend está parado (para evitar conflitos)

### 2. Executar o Script

```bash
cd backend
node geocodificar_contatos_existentes.js
```

### 3. O que o Script Faz

1. **Conecta ao banco de dados**
2. **Busca contatos** sem coordenadas mas com endereço
3. **Geocodifica cada contato:**
   - Prioridade 1: Por CEP (mais preciso)
     - Consulta ViaCEP para obter endereço completo
     - Consulta Nominatim para obter coordenadas
   - Prioridade 2: Por endereço completo
     - Consulta Nominatim diretamente
4. **Salva as coordenadas** no banco de dados
5. **Exibe relatório** com estatísticas

### 4. Exemplo de Saída

```
🚀 Iniciando geocodificação de contatos existentes...

✅ Conectado ao banco de dados

📊 Encontrados 150 contatos para geocodificar

[1/150] Processando: João Silva (ID: 123)
   🔍 Tentando por CEP: 01310-100
   ✅ Geocodificado: (-23.5505, -46.6333)

[2/150] Processando: Maria Santos (ID: 124)
   🔍 Tentando por endereço: Rua das Flores, Centro, São Paulo, SP
   ✅ Geocodificado: (-23.5489, -46.6388)

...

============================================================
📊 RESUMO:
============================================================
✅ Geocodificados com sucesso: 142
❌ Falhas: 8
📍 Total processado: 150
============================================================

✨ Processo concluído!

💡 Dica: Acesse o mapa interativo para ver os contatos geocodificados.
```

## Configuração

### Variáveis de Ambiente

O script usa as seguintes variáveis do `.env`:

```env
DB_NAME=helpchats
DB_USER=postgres
DB_PASS=postgres
DB_HOST=localhost
DB_PORT=5432
```

### Limites

- **Contatos por execução:** 500 (para evitar timeout)
- **Rate limiting:** 1.2 segundos entre requisições (Nominatim permite 1 req/s)
- **Timeout por requisição:** 5 segundos

## Rate Limiting

O script respeita os limites da API Nominatim (OpenStreetMap):
- 1 requisição por segundo
- User-Agent identificado: `HelpChats-CRM/1.0`

**Para grandes volumes (>1000 contatos):**
- Execute o script múltiplas vezes
- Ou considere usar uma API paga (LocationIQ, MapBox, Google Maps)

## Troubleshooting

### Erro de Conexão com Banco de Dados

```
❌ Erro: Connection refused
```

**Solução:**
- Verifique se o PostgreSQL está rodando
- Confirme as credenciais no `.env`
- Teste a conexão: `psql -U postgres -d helpchats`

### Muitas Falhas de Geocodificação

```
❌ Não foi possível geocodificar
```

**Causas comuns:**
- CEP inválido ou não encontrado
- Endereço incompleto ou incorreto
- Timeout da API Nominatim

**Solução:**
- Verifique os dados dos contatos no banco
- Corrija endereços manualmente se necessário
- Execute o script novamente (ele pula contatos já geocodificados)

### Timeout da API

```
❌ Erro ao geocodificar: timeout of 5000ms exceeded
```

**Solução:**
- Aguarde alguns minutos e execute novamente
- A API Nominatim pode estar sobrecarregada
- Considere aumentar o timeout no código (linha com `timeout: 5000`)

## Verificação

Após executar o script, verifique no banco de dados:

```sql
-- Contatos com coordenadas
SELECT COUNT(*) 
FROM "Contacts" 
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Contatos sem coordenadas mas com endereço
SELECT COUNT(*) 
FROM "Contacts" 
WHERE (latitude IS NULL OR longitude IS NULL)
  AND (cep IS NOT NULL OR city IS NOT NULL);
```

## Próximos Passos

Após geocodificar os contatos:

1. **Acesse o mapa interativo:** `/helpchat/mapa-interativo`
2. **Verifique os KPIs:** Devem mostrar números corretos
3. **Teste os filtros:** Por estágio, tags, etc.
4. **Desenhe áreas:** Para análise territorial

## Automação Futura

Para evitar precisar rodar este script novamente:

✅ **Já implementado:** Novos contatos são geocodificados automaticamente ao cadastrar/editar

Este script é necessário apenas para processar contatos **já existentes** no banco de dados.

## Notas Técnicas

### APIs Utilizadas

1. **ViaCEP** (https://viacep.com.br)
   - Gratuita
   - Sem limite de requisições
   - Retorna endereço completo a partir do CEP

2. **Nominatim/OpenStreetMap** (https://nominatim.openstreetmap.org)
   - Gratuita
   - Limite: 1 requisição/segundo
   - Retorna coordenadas a partir de endereço

### Precisão

- **CEP:** Alta precisão (nível de rua)
- **Endereço completo:** Média precisão (nível de bairro)
- **Apenas cidade:** Baixa precisão (centro da cidade)

### Performance

- **Tempo estimado:** ~1.2s por contato
- **500 contatos:** ~10 minutos
- **1000 contatos:** ~20 minutos

## Suporte

Para dúvidas ou problemas:
1. Verifique os logs do script
2. Consulte a documentação em `DOCS/GEOCODIFICACAO_AUTOMATICA_IMPLEMENTADA.md`
3. Entre em contato com o suporte técnico
