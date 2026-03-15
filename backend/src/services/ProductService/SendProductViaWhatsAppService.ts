import Product from "../../models/Product";
import Ticket from "../../models/Ticket";
import AppError from "../../errors/AppError";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";
import SendWhatsAppMedia from "../WbotServices/SendWhatsAppMedia";
import * as fs from "fs";
import * as path from "path";
import axios from "axios";
import logger from "../../utils/logger";

interface Request {
  productId: number;
  ticketId: number;
  companyId: number;
}

interface RequestWithEntities {
  product: Product;
  ticket: Ticket;
}

// Função principal que busca entidades do banco
const SendProductViaWhatsAppService = async ({
  productId,
  ticketId,
  companyId
}: Request): Promise<void> => {
  // Buscar produto
  const product = await Product.findOne({
    where: { id: productId, companyId }
  });

  if (!product) {
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  // Buscar ticket
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId }
  });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  // Delegar para função interna
  await sendProductMessage({ product, ticket });
};

// Função exportada para uso quando já temos as entidades carregadas
export const sendProductMessage = async ({
  product,
  ticket
}: RequestWithEntities): Promise<void> => {
  // Formatar texto do produto
  const productType = product.type === "service" ? "Serviço" : "Produto";
  // Converter price e originalPrice para número (Sequelize DECIMAL retorna string)
  const price = Number(product.price) || 0;
  const originalPrice = product.originalPrice ? Number(product.originalPrice) : null;
  const priceText = product.isPromotion && originalPrice
    ? `R$ ${price.toFixed(2).replace(".", ",")}\n~R$ ${originalPrice.toFixed(2).replace(".", ",")}~`
    : `R$ ${price.toFixed(2).replace(".", ",")}`;

  let messageText = `*${product.name}*\n\n`;
  
  if (product.description) {
    messageText += `${product.description}\n\n`;
  }

  messageText += `💰 Preço: ${priceText}\n`;
  messageText += `📦 Tipo: ${productType}`;

  // Se tiver imagem, enviar como mídia
  if (product.image) {
    try {
      let mediaFilePath: string;
      let needsCleanup = false;

      if (product.image.startsWith("http")) {
        // URL externa — download necessário (fallback para produtos antigos)
        const tempDir = path.join(__dirname, "../../../tmp");
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        const imageUrl = product.image;
        const url = new URL(imageUrl);
        const ext = path.extname(url.pathname) || ".jpg";
        mediaFilePath = path.join(tempDir, `product_${product.id}_${Date.now()}${ext}`);
        await downloadFile(imageUrl, mediaFilePath);
        needsCleanup = true;
      } else {
        // Arquivo local — já está no disco
        const publicFolder = process.env.NODE_ENV === "production"
          ? "/backend/public"
          : path.resolve(__dirname, "../../../public");
        mediaFilePath = path.resolve(publicFolder, product.image);
      }

      if (!fs.existsSync(mediaFilePath)) {
        throw new Error("Image file not found");
      }

      const stats = fs.statSync(mediaFilePath);
      if (stats.size === 0) {
        throw new Error("Image file is empty");
      }

      const ext = path.extname(mediaFilePath);
      const finalMimeType = getMimeType(ext);

      const mediaFile = {
        fieldname: "media",
        originalname: `product_${product.id}${ext}`,
        encoding: "7bit",
        mimetype: finalMimeType,
        size: stats.size,
        destination: path.dirname(mediaFilePath),
        filename: path.basename(mediaFilePath),
        path: mediaFilePath,
      } as any;

      await SendWhatsAppMedia({
        media: mediaFile,
        ticket,
        body: messageText
      });

      // Limpar apenas arquivos temporários (downloads de URL)
      if (needsCleanup) {
        try { fs.unlinkSync(mediaFilePath); } catch (e) { /* ignore */ }
      }
    } catch (error: any) {
      logger.error({
        error: error.message,
        productId: product.id,
        imageUrl: product.image
      }, `Error sending product image`);
      
      // Se falhar ao enviar mídia, enviar apenas texto
      await SendWhatsAppMessage({
        body: messageText,
        ticket
      });
    }
  } else {
    // Se não tiver imagem, enviar apenas texto
    await SendWhatsAppMessage({
      body: messageText,
      ticket
    });
  }

  // Criar oportunidade automaticamente se pipeline estiver habilitado (fire-and-forget)
  try {
    const Company = require("../../models/Company").default;
    Company.findByPk(ticket.companyId, {
      include: [{ model: require("../../models/Plan").default, as: "plan" }]
    }).then((company: any) => {
      if (company?.plan?.usePipeline) {
        const CreateOpportunityFromCatalogService = require("../OpportunityService/CreateOpportunityFromCatalogService").default;
        CreateOpportunityFromCatalogService({
          contactId: ticket.contactId,
          ticketId: ticket.id,
          productId: product.id,
          companyId: ticket.companyId,
          userId: ticket.userId || undefined
        }).catch((err: any) => {
          console.error("Erro ao criar oportunidade a partir do catálogo:", err);
        });
      }
    }).catch((err: any) => {
      console.error("Erro ao verificar pipeline:", err);
    });
  } catch (opportunityError) {
    console.error("Erro ao criar oportunidade a partir do catálogo:", opportunityError);
  }
};

// Função auxiliar para baixar arquivo e retornar mimetype usando axios
const downloadFile = async (url: string, dest: string): Promise<string> => {
  try {
    // Headers para evitar bloqueio 403
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'image/webp,image/apng,image/png,image/jpeg,image/*,*/*;q=0.8',
      'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      'Referer': url.split('/').slice(0, 3).join('/'),
      'Accept-Encoding': 'gzip, deflate, br',
      'Connection': 'keep-alive',
      'Cache-Control': 'no-cache',
      'DNT': '1',
      'Upgrade-Insecure-Requests': '1'
    };

    const response = await axios({
      method: 'GET',
      url: url,
      headers: headers,
      responseType: 'arraybuffer',
      timeout: 30000,
      maxContentLength: 20 * 1024 * 1024, // 20MB
      maxBodyLength: 20 * 1024 * 1024,
      validateStatus: (status) => status >= 200 && status < 400,
      maxRedirects: 5
    });

    // Detectar mimetype do Content-Type da resposta
    let detectedMimeType = '';
    if (response.headers['content-type']) {
      detectedMimeType = response.headers['content-type'].split(';')[0].trim();
    }

    // Salvar arquivo
    const buffer = Buffer.from(response.data);
    if (buffer.length === 0) {
      throw new Error('Downloaded file is empty');
    }

    fs.writeFileSync(dest, buffer);

    return detectedMimeType;
  } catch (error: any) {
    // Limpar arquivo se existir
    if (fs.existsSync(dest)) {
      try {
        fs.unlinkSync(dest);
      } catch (unlinkError) {
        // Ignorar erro ao deletar
      }
    }

    if (error.response) {
      const statusCode = error.response.status;
      const statusText = error.response.statusText || 'Unknown error';
      throw new Error(`Failed to download image: HTTP ${statusCode} - ${statusText}`);
    } else if (error.request) {
      throw new Error('Network error: No response from server');
    } else {
      throw error;
    }
  }
};

// Função auxiliar para determinar MIME type
const getMimeType = (ext: string): string => {
  const mimeTypes: { [key: string]: string } = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp"
  };
  return mimeTypes[ext.toLowerCase()] || "image/jpeg";
};

export default SendProductViaWhatsAppService;
