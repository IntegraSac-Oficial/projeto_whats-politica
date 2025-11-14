import { ICarteiraNode, IConnections, TNodes } from "@shared/types/FlowbuilderNodes";
import ContactWallet from "../../../models/ContactWallet";
import Contact from "../../../models/Contact";
import logger from "../../../utils/logger";

interface CarteiraExecutorResult {
  success: boolean;
  nextNodeHandle?: string;
  error?: string;
}

/**
 * Execute Carteira Node
 * Verifica se o contato está atribuído a algum dos usuários configurados no node
 * Retorna o handle correspondente ou "fallback" se não encontrar
 */
export class CarteiraNodeExecutor {
  /**
   * Execute carteira node logic
   */
  static async execute(
    node: ICarteiraNode,
    contactId: number,
    companyId: number,
    connections: IConnections[],
    nodes: TNodes[]
  ): Promise<CarteiraExecutorResult> {
    try {
      logger.info(`[CARTEIRA EXECUTOR] Iniciado - Node ID: ${node.id}, Contact ID: ${contactId}`);
      logger.info(`[CARTEIRA EXECUTOR] Dados do nó: ${JSON.stringify(node.data)}`);

      // Validar estrutura do nó
      const { userIds } = node.data;
      
      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        logger.warn(`[CARTEIRA EXECUTOR] Node ${node.id} não tem userIds configurados, usando fallback`);
        return {
          success: true,
          nextNodeHandle: "fallback"
        };
      }

      logger.info(`[CARTEIRA EXECUTOR] UserIds configurados: ${JSON.stringify(userIds)}`);

      // Verificar conexões disponíveis
      const nodeConnections = connections.filter(conn => conn.source === node.id);
      logger.info(`[CARTEIRA EXECUTOR] Conexões disponíveis: ${nodeConnections.length}`);

      if (nodeConnections.length === 0) {
        logger.error(`[CARTEIRA EXECUTOR] Não existem conexões para o nó carteira ID: ${node.id}`);
        return {
          success: false,
          error: "Nenhuma conexão encontrada para o nó carteira"
        };
      }

      // Buscar o contato
      const contact = await Contact.findByPk(contactId);

      if (!contact) {
        logger.error(`[CARTEIRA EXECUTOR] Contato com ID ${contactId} não encontrado, usando fallback`);
        return {
          success: true,
          nextNodeHandle: "fallback"
        };
      }

      // Buscar todas as carteiras (wallets) do contato
      const contactWallets = await ContactWallet.findAll({
        where: {
          contactId: contact.id,
          companyId: companyId
        }
      });

      logger.info(`[CARTEIRA EXECUTOR] Contato ${contactId} tem ${contactWallets.length} carteira(s)`);

      if (contactWallets.length === 0) {
        logger.info(`[CARTEIRA EXECUTOR] Contato não tem carteiras atribuídas, usando fallback`);
        return {
          success: true,
          nextNodeHandle: "fallback"
        };
      }

      // Extrair os walletIds (que são os userIds)
      const walletIds = contactWallets.map(cw => cw.walletId);
      logger.info(`[CARTEIRA EXECUTOR] WalletIds do contato: ${JSON.stringify(walletIds)}`);

      // Verificar se algum walletId está na lista de userIds do nó
      let userIndex = -1;
      for (let i = 0; i < userIds.length; i++) {
        if (walletIds.includes(userIds[i])) {
          userIndex = i;
          logger.info(`[CARTEIRA EXECUTOR] WalletId ${userIds[i]} encontrado na posição ${i} da lista`);
          break; // Usa o primeiro match encontrado
        }
      }

      if (userIndex === -1) {
        logger.info(`[CARTEIRA EXECUTOR] Nenhum walletId do contato está na lista de usuários do nó, usando fallback`);
        return {
          success: true,
          nextNodeHandle: "fallback"
        };
      }

      // Se encontrou, usar o handle correspondente
      const sourceHandle = `user_${userIndex}`;
      logger.info(`[CARTEIRA EXECUTOR] Usando handle: ${sourceHandle} para walletId ${userIds[userIndex]}`);

      // Verificar se existe conexão com esse handle
      const hasConnection = nodeConnections.some(conn => conn.sourceHandle === sourceHandle);
      
      if (!hasConnection) {
        logger.warn(`[CARTEIRA EXECUTOR] Conexão com handle ${sourceHandle} não encontrada, usando fallback`);
        return {
          success: true,
          nextNodeHandle: "fallback"
        };
      }

      return {
        success: true,
        nextNodeHandle: sourceHandle
      };

    } catch (error) {
      logger.error(`[CARTEIRA EXECUTOR] Erro ao processar nó Carteira: ${error}`);
      logger.error(`[CARTEIRA EXECUTOR] Stack:`, error);
      
      // Em caso de erro, usar fallback
      return {
        success: true,
        nextNodeHandle: "fallback"
      };
    }
  }
}

