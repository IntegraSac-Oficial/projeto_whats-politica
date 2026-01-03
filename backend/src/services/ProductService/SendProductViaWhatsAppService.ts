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

  // Se tiver imagem, baixar e enviar como mídia
  if (product.image) {
    try {
      const tempDir = path.join(__dirname, "../../../tmp");
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imageUrl = product.image;
      const url = new URL(imageUrl);
      const ext = path.extname(url.pathname) || ".jpg";
      const tempFilePath = path.join(tempDir, `product_${product.id}_${Date.now()}${ext}`);

      // Download da imagem e obter mimetype detectado
      const detectedMimeType = await downloadFile(imageUrl, tempFilePath);

      // Verificar se arquivo foi baixado
      if (!fs.existsSync(tempFilePath)) {
        throw new Error("Failed to download image");
      }

      // Usar mimetype detectado do Content-Type ou inferir da extensão
      let finalMimeType = detectedMimeType || getMimeType(ext);
      
      // Validar se o arquivo realmente existe e tem conteúdo
      const stats = fs.statSync(tempFilePath);
      if (stats.size === 0) {
        throw new Error("Downloaded file is empty");
      }

      // Verificar se o arquivo é realmente uma imagem válida
      const fileBuffer = fs.readFileSync(tempFilePath);
      if (fileBuffer.length === 0) {
        throw new Error("Downloaded file is empty");
      }

      // Validar assinatura do arquivo (magic bytes)
      const isPNG = fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4E && fileBuffer[3] === 0x47;
      const isJPEG = fileBuffer[0] === 0xFF && fileBuffer[1] === 0xD8;
      
      if (isPNG && !finalMimeType.includes("png")) {
        finalMimeType = "image/png";
      } else if (isJPEG && !finalMimeType.includes("jpeg") && !finalMimeType.includes("jpg")) {
        finalMimeType = "image/jpeg";
      }

      // Criar objeto de mídia no formato esperado pelo SendWhatsAppMedia
      const mediaFile = {
        fieldname: "media",
        originalname: `product_${product.id}${ext}`,
        encoding: "7bit",
        mimetype: finalMimeType,
        size: stats.size,
        destination: path.dirname(tempFilePath),
        filename: path.basename(tempFilePath),
        path: tempFilePath,
        buffer: fileBuffer
      } as any;

      // Enviar como mídia com caption
      await SendWhatsAppMedia({
        media: mediaFile,
        ticket,
        body: messageText
      });

      // Limpar arquivo temporário
      try {
        fs.unlinkSync(tempFilePath);
      } catch (error) {
        logger.warn(`Failed to delete temp file: ${tempFilePath}`);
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

  // Criar oportunidade automaticamente se pipeline estiver habilitado
  try {
    const Company = require("../../models/Company").default;
    const company = await Company.findByPk(ticket.companyId, {
      include: [{ model: require("../../models/Plan").default, as: "plan" }]
    });

    if (company?.plan?.usePipeline) {
      const CreateOpportunityFromCatalogService = require("../OpportunityService/CreateOpportunityFromCatalogService").default;
      await CreateOpportunityFromCatalogService({
        contactId: ticket.contactId,
        ticketId: ticket.id,
        productId: product.id,
        companyId: ticket.companyId,
        userId: ticket.userId || undefined
      });
    }
  } catch (opportunityError) {
    // Não falhar o envio do produto se houver erro ao criar oportunidade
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
