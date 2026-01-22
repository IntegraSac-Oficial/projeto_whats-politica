/**
 * Serviço para gerenciar mídia da Meta WhatsApp Cloud API
 * Upload e download de mídias
 */

import axios from "axios";
import fs from "fs";
import path from "path";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import metaApiConfig from "../../config/metaApi";
import { v4 as uuidv4 } from "uuid";

class MetaMediaService {
  /**
   * Faz download de mídia da Meta
   */
  async downloadMedia(whatsappId: number, mediaId: string): Promise<string> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken) {
        throw new Error("WhatsApp ou token não encontrado");
      }

      // 1. Obter URL da mídia
      const mediaInfoResponse = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${mediaId}`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` }
        }
      );

      const mediaUrl = mediaInfoResponse.data.url;
      const mimeType = mediaInfoResponse.data.mime_type;

      // 2. Fazer download do arquivo
      const mediaResponse = await axios.get(mediaUrl, {
        headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
        responseType: "arraybuffer"
      });

      // 3. Determinar extensão
      const extension = this.getExtensionFromMimeType(mimeType);
      
      // 4. Salvar arquivo
      const filename = `${uuidv4()}.${extension}`;
      // Usar padrão do sistema: public/company{companyId}/
      const uploadDir = path.resolve(__dirname, "..", "..", "..", "public", `company${whatsapp.companyId}`);
      
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const filePath = path.join(uploadDir, filename);
      fs.writeFileSync(filePath, Buffer.from(mediaResponse.data));

      // 5. Retornar apenas o nome do arquivo (frontend adiciona o caminho company{id}/)
      // Isso segue o padrão do resto do sistema onde mediaUrl é só o filename
      const publicUrl = filename;
      
      logger.info({ whatsappId, mediaId, filename }, "✅ Mídia baixada com sucesso");
      
      return publicUrl;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, mediaId }, "❌ Erro ao baixar mídia");
      throw new Error("Falha ao baixar mídia");
    }
  }

  /**
   * Faz upload de mídia para a Meta
   */
  async uploadMedia(
    whatsappId: number,
    filePath: string,
    mimeType: string
  ): Promise<string> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      // Ler arquivo
      const fileBuffer = fs.readFileSync(filePath);
      const filename = path.basename(filePath);

      // Criar FormData
      const FormData = require("form-data");
      const formData = new FormData();
      formData.append("messaging_product", "whatsapp");
      formData.append("file", fileBuffer, {
        filename,
        contentType: mimeType
      });

      // Upload para Meta
      const response = await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/media`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${whatsapp.metaAccessToken}`,
            ...formData.getHeaders()
          }
        }
      );

      const mediaId = response.data.id;
      
      logger.info({ whatsappId, mediaId, filename }, "✅ Mídia enviada para Meta");
      
      return mediaId;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao fazer upload de mídia");
      throw new Error("Falha ao fazer upload de mídia");
    }
  }

  /**
   * Obtém extensão pelo mime type
   */
  private getExtensionFromMimeType(mimeType: string): string {
    const mimeMap: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "video/mp4": "mp4",
      "video/3gpp": "3gp",
      "audio/aac": "aac",
      "audio/mp4": "m4a",
      "audio/mpeg": "mp3",
      "audio/amr": "amr",
      "audio/ogg": "ogg",
      "application/pdf": "pdf",
      "application/msword": "doc",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
      "application/vnd.ms-excel": "xls",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx"
    };

    return mimeMap[mimeType] || "bin";
  }
}

export default new MetaMediaService();



















