#!/bin/bash

# Script para substituir console.log por logger em produção
# Mantém desenvolvimento intacto

echo "🔧 Corrigindo console.log para logger..."

# Arquivo 1: CheckIsValidContact.ts
sed -i 's/console\.log(err);/logger.error("Erro ao verificar contato:", err);/g' src/services/WbotServices/CheckIsValidContact.ts

# Arquivo 2: addLogs.ts  
sed -i 's/console\.log(logs)/logger.debug(`Log directory: ${logs}`)/g' src/helpers/addLogs.ts
sed -i 's/console\.log(`Novo Arquivo de log adicionado ${filePath}\\n \\n ${text}`);/logger.debug(`Novo Arquivo de log adicionado ${filePath}`);/g' src/helpers/addLogs.ts
sed -i 's/console\.log(`Texto adicionado ao arquivo de log ${filePath}\\n \\n ${text}`);/logger.debug(`Texto adicionado ao arquivo de log ${filePath}`);/g' src/helpers/addLogs.ts
sed -i 's/console\.error('\''Erro ao manipular o arquivo de log:'\'', err);/logger.error('\''Erro ao manipular o arquivo de log:'\'', err);/g' src/helpers/addLogs.ts

# Arquivo 3: useMultiFileAuthState.ts
sed -i 's/console\.log("writeData error", error);/logger.debug("writeData error", error);/g' src/helpers/useMultiFileAuthState.ts

# Arquivo 4: UpdateWhatsAppService.ts
sed -i 's/console\.log('\''🔧 \[UpdateWhatsAppService\]/logger.debug('\''🔧 \[UpdateWhatsAppService\]/g' src/services/WhatsappService/UpdateWhatsAppService.ts

# Arquivo 5: SendWhatsAppMessageAPI.ts
sed -i 's/console\.log(err);/logger.error("Erro ao enviar mensagem:", err);/g' src/services/WbotServices/SendWhatsAppMessageAPI.ts

# Arquivo 6: DeleteWhatsAppMessage.ts
sed -i 's/console\.log(err);/logger.error("Erro ao deletar mensagem:", err);/g' src/services/WbotServices/DeleteWhatsAppMessage.ts

# Arquivo 7: wbotClosedTickets.ts
sed -i "s/console\.error('Erro:', error);/logger.error('Erro ao fechar tickets:', error);/g" src/services/WbotServices/wbotClosedTickets.ts

# Arquivo 8: DeleteWhatsAppService.ts
sed -i 's/console\.error(`Erro ao fazer logout do WhatsMeow/logger.error(`Erro ao fazer logout do WhatsMeow/g' src/services/WhatsappService/DeleteWhatsAppService.ts

# Arquivo 9: ListTicketsServiceReport.ts
sed -i 's/console\.log(params)/logger.debug("ListTicketsServiceReport params:", params)/g' src/services/TicketServices/ListTicketsServiceReport.ts

# Arquivo 10: ImportWhatsAppMessageService.ts
sed -i 's/console\.error(`Erro ao processar mensagem/logger.error(`Erro ao processar mensagem/g' src/services/WhatsappService/ImportWhatsAppMessageService.ts

# Arquivo 11: DeleteTicketService.ts
sed -i 's/console\.error("Error on delete ticket: ", error);/logger.error("Error on delete ticket:", error);/g' src/services/TicketServices/DeleteTicketService.ts

# Adicionar import do logger onde necessário
echo "📦 Adicionando imports do logger..."

# addLogs.ts
if ! grep -q "import logger from" src/helpers/addLogs.ts; then
    sed -i '1i import logger from "../utils/logger";' src/helpers/addLogs.ts
fi

# useMultiFileAuthState.ts
if ! grep -q "import logger from" src/helpers/useMultiFileAuthState.ts; then
    sed -i '4i import logger from "../utils/logger";' src/helpers/useMultiFileAuthState.ts
fi

echo "✅ Console.log corrigidos!"
echo "🔨 Recompilando backend..."

npm run build

echo "✅ Correção concluída!"
