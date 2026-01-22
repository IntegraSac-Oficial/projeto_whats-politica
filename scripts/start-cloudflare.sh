#!/bin/bash
# Script bash para iniciar Cloudflare Tunnel para Meta API WhatsApp
# Uso: ./scripts/start-cloudflare.sh [PORTA]

PORT=${1:-8080}

echo "🚀 Iniciando Cloudflare Tunnel para porta $PORT..."
echo ""
echo "⚠️  IMPORTANTE:"
echo "   1. Copie a URL 'https://...trycloudflare.com' que aparecerá abaixo"
echo "   2. Configure no Facebook Developers:"
echo "      Callback URL: https://SUA_URL.trycloudflare.com/webhook/meta"
echo "      Verify Token: helpchats"
echo ""
echo "Pressione Ctrl+C para parar o túnel"
echo ""

# Verificar se cloudflared está instalado
if ! command -v cloudflared &> /dev/null; then
    echo "❌ cloudflared não encontrado!"
    echo ""
    echo "Instale o cloudflared:"
    echo "  Linux: wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && sudo dpkg -i cloudflared-linux-amd64.deb"
    echo "  Mac: brew install cloudflared"
    exit 1
fi

# Iniciar Cloudflare Tunnel
echo "✅ cloudflared encontrado, iniciando túnel..."
echo ""

cloudflared tunnel --url http://localhost:$PORT

