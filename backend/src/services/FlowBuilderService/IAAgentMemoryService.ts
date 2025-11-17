import IAAgentMemory from "../../models/IAAgentMemory";
import logger from "../../utils/logger";
import { Op, Sequelize } from "sequelize";
import sequelize from "../../database";

interface Message {
  role: string;
  content: string;
}

/**
 * Serviço para recuperar o histórico de mensagens de um agente IA
 */
export async function GetIAAgentMemoryService(
  conversationId: string,
  nodeId: string,
  flowId: number,
  companyId: number,
  limit: number = 10 // Limitar o número de mensagens para evitar tokens excessivos
): Promise<Message[]> {
  try {
    logger.info(`[MEMORY GET] Buscando histórico: conversationId=${conversationId}, nodeId=${nodeId}, flowId=${flowId}, companyId=${companyId}, limit=${limit}`);
    
    const memories = await IAAgentMemory.findAll({
      where: {
        conversationId,
        nodeId,
        flowId,
        companyId
      },
      order: [['createdAt', 'ASC']],
      limit
    });

    logger.info(`[MEMORY GET] Encontradas ${memories.length} mensagens no banco de dados`);

    // Transformar para o formato esperado pelo provedor de IA
    const messages = memories.map(memory => ({
      role: memory.role,
      content: memory.content
    }));

    logger.info(`[MEMORY GET] Retornando ${messages.length} mensagens do histórico`);
    if (messages.length > 0) {
      logger.info(`[MEMORY GET] Primeira mensagem: role=${messages[0].role}, content=${messages[0].content.substring(0, 50)}...`);
      logger.info(`[MEMORY GET] Última mensagem: role=${messages[messages.length - 1].role}, content=${messages[messages.length - 1].content.substring(0, 50)}...`);
    }
    return messages;
  } catch (error: any) {
    logger.error(`[MEMORY GET] Erro ao recuperar histórico de memória: ${error.message}`);
    logger.error(`[MEMORY GET] Stack: ${error.stack}`);
    return []; // Em caso de erro, retornar array vazio para não bloquear a execução
  }
}

/**
 * Serviço para salvar uma mensagem na memória do agente IA
 */
export async function SaveIAAgentMemoryService(
  conversationId: string,
  nodeId: string,
  flowId: number,
  companyId: number,
  role: string,
  content: string
): Promise<void> {
  try {
    logger.info(`[MEMORY SAVE] Salvando mensagem: conversationId=${conversationId}, nodeId=${nodeId}, flowId=${flowId}, companyId=${companyId}, role=${role}, contentLength=${content.length}`);
    
    const memory = await IAAgentMemory.create({
      conversationId,
      nodeId,
      flowId,
      companyId,
      role,
      content
    });

    logger.info(`[MEMORY SAVE] Mensagem salva com sucesso. ID: ${memory.id}, createdAt: ${memory.createdAt}`);
    
    // Limpar mensagens antigas se necessário
    await cleanOldMessagesIfNeeded(conversationId, nodeId, companyId);
  } catch (error: any) {
    const errorMessage = error.message || String(error);
    const isTableNotExists = errorMessage.includes("doesn't exist") || 
                            errorMessage.includes("Table") && errorMessage.includes("doesn't exist") ||
                            errorMessage.includes("Unknown table");
    
    if (isTableNotExists) {
      logger.error(`[MEMORY SAVE] ERRO CRÍTICO: Tabela IAAgentMemories não existe no banco de dados!`);
      logger.error(`[MEMORY SAVE] Execute a migração: npm run db:migrate`);
      logger.error(`[MEMORY SAVE] Ou execute o SQL em: src/database/create-ia-agent-memory-table.sql`);
    } else {
      logger.error(`[MEMORY SAVE] Erro ao salvar mensagem na memória: ${errorMessage}`);
      logger.error(`[MEMORY SAVE] Stack: ${error.stack}`);
    }
    logger.error(`[MEMORY SAVE] Dados: conversationId=${conversationId}, nodeId=${nodeId}, flowId=${flowId}, companyId=${companyId}`);
    // Não lançar exceção para não interromper o fluxo
  }
}

/**
 * Serviço para limpar o histórico de um nó específico ou uma conversa inteira
 */
export async function ClearIAAgentMemoryService(
  conversationId: string,
  nodeId?: string,
  flowId?: number,
  companyId?: number
): Promise<number> {
  try {
    const where: any = { conversationId };
    
    if (nodeId) where.nodeId = nodeId;
    if (flowId) where.flowId = flowId;
    if (companyId) where.companyId = companyId;
    
    logger.info(`[CLEAR MEMORY] Limpando memória: conversationId=${conversationId}${nodeId ? ', nodeId=' + nodeId : ''}${companyId ? ', companyId=' + companyId : ''}`);
    
    const deletedCount = await IAAgentMemory.destroy({ where });
    
    logger.info(`[CLEAR MEMORY] Memória limpa com sucesso. ${deletedCount} mensagens removidas.`);
    return deletedCount;
  } catch (error: any) {
    logger.error(`[CLEAR MEMORY] Erro ao limpar memória: ${error.message}`);
    throw error;
  }
}

/**
 * Serviço para limpar memória por cliente (contactId)
 */
export async function ClearIAAgentMemoryByContactService(
  contactId: number,
  companyId: number,
  nodeId?: string,
  flowId?: number
): Promise<number> {
  try {
    const conversationIdPattern = `contact-${contactId}%`;
    
    const where: any = {
      conversationId: {
        [Op.like]: conversationIdPattern
      },
      companyId
    };
    
    if (nodeId) where.nodeId = nodeId;
    if (flowId) where.flowId = flowId;
    
    logger.info(`[CLEAR MEMORY BY CONTACT] Limpando memória para contactId=${contactId}, companyId=${companyId}${nodeId ? ', nodeId=' + nodeId : ''}${flowId ? ', flowId=' + flowId : ''}`);
    
    const deletedCount = await IAAgentMemory.destroy({ where });
    
    logger.info(`[CLEAR MEMORY BY CONTACT] Memória limpa com sucesso. ${deletedCount} mensagens removidas.`);
    return deletedCount;
  } catch (error: any) {
    logger.error(`[CLEAR MEMORY BY CONTACT] Erro ao limpar memória: ${error.message}`);
    throw error;
  }
}

/**
 * Serviço para listar memórias por cliente (para dashboard)
 */
export async function ListIAAgentMemoryByContactService(
  contactId: number,
  companyId: number,
  limit: number = 50
): Promise<Array<{
  conversationId: string;
  nodeId: string;
  flowId: number;
  messageCount: number;
  lastMessageAt: Date | null;
}>> {
  try {
    const conversationIdPattern = `contact-${contactId}%`;
    
    const memories = await IAAgentMemory.findAll({
      where: {
        conversationId: {
          [Op.like]: conversationIdPattern
        },
        companyId
      },
      attributes: [
        'conversationId',
        'nodeId',
        'flowId',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'messageCount'],
        [Sequelize.fn('MAX', Sequelize.col('createdAt')), 'lastMessageAt']
      ],
      group: ['conversationId', 'nodeId', 'flowId'],
      order: [[Sequelize.fn('MAX', Sequelize.col('createdAt')), 'DESC']],
      limit,
      raw: true
    });
    
    return memories.map((m: any) => ({
      conversationId: m.conversationId,
      nodeId: m.nodeId,
      flowId: m.flowId,
      messageCount: parseInt(m.messageCount) || 0,
      lastMessageAt: m.lastMessageAt
    }));
  } catch (error: any) {
    logger.error(`[LIST MEMORY BY CONTACT] Erro ao listar memórias: ${error.message}`);
    throw error;
  }
}

/**
 * Limpa mensagens antigas para evitar crescimento excessivo do banco
 * - Memória por ticket: 30 dias
 * - Memória por cliente: 60 dias (mais agressiva para evitar acúmulo)
 */
async function cleanOldMessagesIfNeeded(
  conversationId: string,
  nodeId: string,
  companyId: number
): Promise<void> {
  try {
    // Determinar tipo de memória baseado no conversationId
    const isContactMemory = conversationId.startsWith('contact-');
    const retentionDays = isContactMemory ? 60 : 30; // 60 dias para memória por cliente, 30 para ticket
    
    logger.info(`[CLEANUP] Limpando mensagens antigas para conversationId=${conversationId}, tipo=${isContactMemory ? 'cliente' : 'ticket'}, retenção=${retentionDays} dias`);
    
    // Verificar quantas mensagens existem para esta conversa
    const count = await IAAgentMemory.count({
      where: {
        conversationId,
        nodeId,
        companyId
      }
    });
    
    // Se tiver mais de 100 mensagens, manter apenas as 50 mais recentes
    if (count > 100) {
      logger.info(`[CLEANUP] ConversationId tem ${count} mensagens, mantendo apenas as 50 mais recentes`);
      
      // Encontrar as IDs das 50 mensagens mais recentes para preservar
      const recentMessages = await IAAgentMemory.findAll({
        where: {
          conversationId,
          nodeId,
          companyId
        },
        attributes: ['id'],
        order: [['createdAt', 'DESC']],
        limit: 50
      });
      
      const idsToKeep = recentMessages.map(msg => msg.id);
      
      // Excluir todas as outras mensagens
      const deletedCount = await IAAgentMemory.destroy({
        where: {
          conversationId,
          nodeId,
          companyId,
          id: {
            [Op.notIn]: idsToKeep
          }
        }
      });
      
      logger.info(`[CLEANUP] Removidas ${deletedCount} mensagens antigas. Mantidas as 50 mais recentes.`);
    }
    
    // Limpar mensagens com mais de X dias (baseado no tipo de memória)
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const deletedOldCount = await IAAgentMemory.destroy({
      where: {
        conversationId,
        nodeId,
        companyId,
        createdAt: {
          [Op.lt]: cutoffDate
        }
      }
    });
    
    if (deletedOldCount > 0) {
      logger.info(`[CLEANUP] Removidas ${deletedOldCount} mensagens com mais de ${retentionDays} dias`);
    }
  } catch (error: any) {
    logger.error(`[CLEANUP] Erro ao limpar mensagens antigas: ${error.message}`);
  }
}

