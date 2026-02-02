#!/bin/bash

# Script de build do serviço WhatsMeow
# Execute este script no ambiente Linux/Docker onde Go está instalado

echo "🔨 Compilando serviço WhatsMeow..."

# Limpar build anterior
rm -f whatsmeow-service

# Compilar
go build -o whatsmeow-service ./cmd/server

if [ $? -eq 0 ]; then
    echo "✅ Compilação bem-sucedida!"
    echo "📦 Binário gerado: whatsmeow-service"
    ls -lh whatsmeow-service
else
    echo "❌ Erro na compilação!"
    exit 1
fi
