#!/bin/sh

# Gera env-config.js com variáveis de ambiente em runtime
# Isso permite que o frontend-berry use variáveis do docker-compose/.env
# sem precisar rebuildar a imagem Docker

ENV_CONFIG="/usr/share/nginx/html/env-config.js"

rm -f "$ENV_CONFIG"
touch "$ENV_CONFIG"

echo "window.ENV = {" >> "$ENV_CONFIG"

# Captura todas as variáveis VITE_*
for envvar in $(printenv | grep -E "^VITE_" | sort); do
  key=$(echo "$envvar" | cut -d= -f1)
  value=$(echo "$envvar" | cut -d= -f2-)
  echo "  \"$key\": \"$value\"," >> "$ENV_CONFIG"
done

# Também captura variáveis sem prefixo que o app precisa
for var in BACKEND_URL FRONTEND_URL ENV_TOKEN NUMBER_SUPPORT FACEBOOK_APP_ID REQUIRE_BUSINESS_MANAGEMENT; do
  value=$(printenv "$var" 2>/dev/null)
  if [ -n "$value" ]; then
    echo "  \"$var\": \"$value\"," >> "$ENV_CONFIG"
    # Também gera com prefixo VITE_APP_ para compatibilidade
    echo "  \"VITE_APP_$var\": \"$value\"," >> "$ENV_CONFIG"
  fi
done

echo "}" >> "$ENV_CONFIG"

echo "env-config.js gerado com sucesso"
