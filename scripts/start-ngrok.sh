#!/bin/bash
# Script bash para iniciar ngrok para Meta API WhatsApp
# Uso: ./scripts/start-ngrok.sh [PORTA]

PORT=${1:-8080}

echo "🚀 Iniciando ngrok para porta $PORT..."
echo ""
echo "⚠️  IMPORTANTE:"
echo "   1. Copie a URL 'Forwarding' que aparecerá abaixo"
echo "   2. Configure no Facebook Developers:"
echo "      Callback URL: https://SUA_URL.ngrok-free.app/webhook/meta"
echo "      Verify Token: helpchats"
echo ""
echo "📊 Interface web do ngrok: http://127.0.0.1:4040"
echo ""
echo "Pressione Ctrl+C para parar o ngrok"
echo ""

# Verificar se ngrok está instalado
if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok não encontrado!"
    echo ""
    echo "Instale o ngrok:"
    echo "  Linux: curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && echo 'deb https://ngrok-agent.s3.amazonaws.com buster main' | sudo tee /etc/apt/sources.list.d/ngrok.list && sudo apt update && sudo apt install ngrok"
    echo "  Mac: brew install ngrok/ngrok/ngrok"
    echo "  Configure authtoken: ngrok config add-authtoken SEU_TOKEN"
    exit 1
fi

# Iniciar ngrok
echo "✅ ngrok encontrado, iniciando túnel..."
echo ""

ngrok http $PORT

