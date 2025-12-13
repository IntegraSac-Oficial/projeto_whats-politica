#!/bin/bash
# Script para compilar o serviço WhatsMeow

echo "🔨 Compilando serviço WhatsMeow..."

# Build via Docker
docker compose -f ../services-dev.yml build whatsmeow-service

if [ $? -eq 0 ]; then
    echo "✅ Compilação concluída com sucesso!"
    echo ""
    echo "Para iniciar o serviço, execute:"
    echo "  docker compose -f ../services-dev.yml up -d whatsmeow-service"
    echo ""
    echo "Para ver os logs:"
    echo "  docker compose -f ../services-dev.yml logs -f whatsmeow-service"
else
    echo "❌ Erro na compilação. Verifique os logs acima."
    exit 1
fi

