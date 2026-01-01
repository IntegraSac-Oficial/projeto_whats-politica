import Ticket from "../../models/Ticket";
import Product from "../../models/Product";
import AppError from "../../errors/AppError";
import { sendProductMessage } from "./SendProductViaWhatsAppService";
import { delay } from "baileys";
import logger from "../../utils/logger";
import { Op } from "sequelize";

interface Request {
  productIds: number[];
  ticketId: number;
  companyId: number;
  delayBetweenMessages?: number; // Delay em ms entre envios (padrão: 2000ms)
}

const SendMultipleProductsViaWhatsAppService = async ({
  productIds,
  ticketId,
  companyId,
  delayBetweenMessages = 2000
}: Request): Promise<void> => {
  if (!productIds || productIds.length === 0) {
    throw new AppError("ERR_NO_PRODUCTS_SELECTED", 400);
  }

  // Buscar ticket uma única vez
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId }
  });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  // Buscar todos os produtos de uma vez (evita N queries)
  const products = await Product.findAll({
    where: {
      id: { [Op.in]: productIds },
      companyId
    }
  });

  // Criar mapa para manter a ordem original dos productIds
  const productMap = new Map<number, Product>();
  products.forEach(product => {
    productMap.set(product.id, product);
  });

  // Enviar cada produto na ordem solicitada
  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < productIds.length; i++) {
    const productId = productIds[i];
    const product = productMap.get(productId);

    if (!product) {
      logger.warn(`Product ${productId} not found, skipping`);
      errorCount++;
      continue;
    }

    try {
      // Usar função que aceita entidades já carregadas
      await sendProductMessage({ product, ticket });
      successCount++;

      // Delay entre mensagens (exceto na última)
      if (i < productIds.length - 1) {
        await delay(delayBetweenMessages);
      }
    } catch (error: any) {
      logger.error(`Error sending product ${productId}: ${error.message}`);
      errorCount++;
      // Continuar com os próximos produtos mesmo se um falhar
    }
  }

  // Log resumo
  if (errorCount > 0) {
    logger.warn(`Sent ${successCount}/${productIds.length} products. ${errorCount} failed.`);
  }
};

export default SendMultipleProductsViaWhatsAppService;
