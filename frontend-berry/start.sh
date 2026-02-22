#!/bin/sh

# Gera env-config.js com variáveis de ambiente runtime
/env.sh

# Inicia nginx em foreground
nginx -g "daemon off;"
