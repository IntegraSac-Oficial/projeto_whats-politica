#!/bin/bash

# Script para testar conexão WhatsMeow
# Execute: bash test_whatsmeow_connection.sh <whatsapp_id>

WHATSAPP_ID=$1
API_KEY="whatsmeow-secret-key-123"
API_URL="http://localhost:8081"

if [ -z "$WHATSAPP_ID" ]; then
    echo "Uso: bash test_whatsmeow_connection.sh <whatsapp_id>"
    exit 1
fi

echo "=== Testando WhatsMeow para WhatsApp ID: $WHATSAPP_ID ==="
echo ""

# 1. Testar health
echo "1. Testando health do serviço..."
curl -s "$API_URL/api/v1/health"
echo -e "\n"

# 2. Iniciar sessão
echo "2. Iniciando sessão..."
curl -s -X POST "$API_URL/api/v1/sessions/$WHATSAPP_ID/start" \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"companyId": 1}'
echo -e "\n"

# 3. Verificar status
echo "3. Verificando status..."
curl -s "$API_URL/api/v1/sessions/$WHATSAPP_ID/status" \
  -H "X-API-Key: $API_KEY"
echo -e "\n"

# 4. Verificar mapeamento no banco
echo "4. Verificando mapeamento no banco..."
docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT * FROM whatsmeow_device_mapping WHERE whatsapp_id = $WHATSAPP_ID;"
echo ""

# 5. Verificar devices no banco
echo "5. Verificando devices no banco..."
docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT jid, platform, push_name FROM whatsmeow_device LIMIT 5;"
echo ""

echo "=== Teste concluído ==="

