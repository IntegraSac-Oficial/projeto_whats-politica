import { handleMsgAck } from "../services/WbotServices/wbotMessageListener";
import logger from "../utils/logger";

export default {
  key: `${process.env.DB_NAME}-handleMessageAck`,
  options: {
    priority: 1
  },
  async handle({ data }) {
    try {
      const { msg, chat, companyId } = data;
      await handleMsgAck(msg, chat, companyId);
    } catch (error) {
      logger.error(`Erro ao processar mensagem de ACK: ${error}`);
    }
  },
};
