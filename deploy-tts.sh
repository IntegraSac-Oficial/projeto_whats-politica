#!/bin/bash

# Script de Deploy TTS para Produção
# Uso: ./deploy-tts.sh

set -e

echo "🚀 Iniciando deploy do TTS em produção..."
echo ""

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Função para printar com cor
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# 1. Verificar se docker-compose existe
if ! command -v docker-compose &> /dev/null; then
    print_error "docker-compose não encontrado. Instale o Docker Compose primeiro."
    exit 1
fi

print_success "Docker Compose encontrado"

# 2. Verificar se o arquivo docker-compose.yml existe
if [ ! -f "docker-compose.yml" ]; then
    print_error "docker-compose.yml não encontrado no diretório atual"
    exit 1
fi

print_success "docker-compose.yml encontrado"

# 3. Fazer backup do banco (opcional)
read -p "Deseja fazer backup do banco antes? (s/N): " backup
if [[ $backup =~ ^[Ss]$ ]]; then
    echo "📦 Fazendo backup do banco..."
    docker-compose exec -T postgres pg_dump -U postgres helpchats > backup_$(date +%Y%m%d_%H%M%S).sql
    print_success "Backup criado"
fi

# 4. Parar o backend
echo ""
echo "🛑 Parando o backend..."
docker-compose stop backend

# 5. Rebuildar o container
echo ""
echo "🔨 Rebuilding backend container..."
docker-compose build --no-cache backend

print_success "Container rebuilded"

# 6. Executar migrations
echo ""
echo "📊 Executando migrations..."
docker-compose up -d postgres redis rabbitmq
sleep 5
docker-compose run --rm backend npm run db:migrate

print_success "Migrations executadas"

# 7. Reiniciar o backend
echo ""
echo "🔄 Reiniciando backend..."
docker-compose up -d backend

print_success "Backend reiniciado"

# 8. Verificar logs
echo ""
echo "📋 Verificando logs (aguarde 10 segundos)..."
sleep 10
docker-compose logs --tail=50 backend | grep -i "tts\|piper\|conectado" || true

# 9. Testar se o Piper está disponível
echo ""
echo "🧪 Testando Piper TTS..."
docker-compose exec -T backend sh -c "python3 -c 'from piper import PiperVoice; print(\"Piper OK\")'" && print_success "Piper está funcionando" || print_error "Erro ao testar Piper"

# 10. Verificar modelos
echo ""
echo "📁 Verificando modelos baixados..."
docker-compose exec -T backend ls -lh /backend/piper-models/

# Finalização
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
print_success "Deploy concluído!"
echo ""
echo "📝 Próximos passos:"
echo "   1. Acesse Administração → Configurações → TTS"
echo "   2. Configure o provedor (Piper/OpenAI/Azure)"
echo "   3. Habilite TTS nos nodes do FlowBuilder"
echo ""
echo "📖 Documentação completa: DEPLOYMENT_TTS.md"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
