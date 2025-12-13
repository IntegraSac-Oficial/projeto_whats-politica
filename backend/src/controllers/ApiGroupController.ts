import { Request, Response } from "express";
import * as Yup from "yup";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";
import Contact from "../models/Contact";
import CreateOrUpdateContactService from "../services/ContactServices/CreateOrUpdateContactService";
import { getWbot } from "../libs/wbot";
import logger from "../utils/logger";
import { WhatsAppServiceFactory } from "../services/WhatsappService/WhatsAppServiceFactory";
import { IGroupMetadata } from "../services/WhatsappService/interfaces/IWhatsAppProvider";
import { formatGroupId } from "../helpers/formatGroupId";
import { formatParticipant } from "../helpers/formatParticipant";
import { GroupMetadata } from "baileys";
import { Op } from "sequelize";

/**
 * Helper para validar token e buscar whatsapp
 */
const getWhatsAppFromToken = async (req: Request) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }
  
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }
  
  // Verificar se grupos são permitidos
  if (!whatsapp.allowGroup) {
    throw new AppError("Groups not allowed for this WhatsApp instance", 403);
  }
  
  return { whatsapp, companyId: whatsapp.companyId };
};

/**
 * Converte GroupMetadata do Baileys para IGroupMetadata
 */
const convertBaileysGroupMetadata = (metadata: GroupMetadata): IGroupMetadata => {
  return {
    id: metadata.id,
    subject: metadata.subject || "",
    desc: metadata.desc,
    participants: (metadata.participants || []).map(p => ({
      id: p.id,
      admin: p.admin as 'admin' | 'superadmin' | undefined
    })),
    creation: metadata.creation,
    owner: metadata.owner,
    size: metadata.size
  };
};

// ========== ENDPOINTS ==========

/**
 * Criar novo grupo
 * POST /api/groups
 */
export const createGroup = async (req: Request, res: Response): Promise<Response> => {
  const { subject, participants, description } = req.body;

  // 1. Validar token e buscar whatsapp
  const { whatsapp, companyId } = await getWhatsAppFromToken(req);

  // 2. Validação de entrada
  const schema = Yup.object().shape({
    subject: Yup.string()
      .required("Subject is required")
      .min(1, "Subject must have at least 1 character")
      .max(255, "Subject must have at most 255 characters"),
    participants: Yup.array()
      .of(Yup.string().matches(/^\d+$/, "Invalid participant format. Only numbers allowed"))
      .required("Participants are required")
      .min(1, "At least 1 participant is required"),
    description: Yup.string()
      .max(1024, "Description must have at most 1024 characters")
      .nullable()
  });

  try {
    await schema.validate({ subject, participants, description });
  } catch (err: any) {
    throw new AppError(err.message, 400);
  }

  // Variáveis para validação (no escopo da função para uso no catch)
  let validatedParticipants: string[] = [];
  let invalidParticipants: Array<{participant: string; error: string}> = [];

  try {
    // 3. Formatar participantes e verificar se existem no WhatsApp
    validatedParticipants = [];
    invalidParticipants = [];

    // Decidir provider ou Baileys para verificação
    const useProviderForCheck = whatsapp?.channel === "whatsapp" && 
                                (whatsapp?.provider === "whatsmeow" || 
                                 whatsapp?.provider === "meta" || 
                                 whatsapp?.provider === "metaapi" ||
                                 whatsapp?.provider === "cloudapi");

    for (const participant of participants) {
      const { jid, error } = formatParticipant(participant);
      if (error || !jid) {
        invalidParticipants.push({
          participant: participant.toString(),
          error: error || "Unknown formatting error"
        });
        continue;
      }

      // Verificar se o número existe no WhatsApp e usar o JID correto retornado
      // O WhatsApp pode retornar um JID diferente (corrigido) que deve ser usado
      try {
        const wbot = getWbot(whatsapp.id);
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout checking WhatsApp number')), 10000);
        });

        const checkResult = await Promise.race([
          wbot.onWhatsApp(jid),
          timeoutPromise
        ]) as Array<{exists: boolean; jid: string}>;

        if (checkResult && checkResult.length > 0 && checkResult[0].exists) {
          // Usar o JID correto retornado pelo WhatsApp (pode ser diferente do formatado)
          const correctJid = checkResult[0].jid;
          validatedParticipants.push(correctJid);
          logger.info({ participant, originalJid: jid, correctJid }, '✅ Participante válido no WhatsApp (JID corrigido)');
        } else {
          invalidParticipants.push({
            participant: participant.toString(),
            error: "Number not found on WhatsApp"
          });
          logger.warn({ participant, jid }, '❌ Participante não encontrado no WhatsApp');
        }
      } catch (checkError: any) {
        logger.warn({ participant, jid, error: checkError?.message || checkError }, '⚠️ Não foi possível verificar número, adicionando mesmo assim');
        // Se não conseguir verificar mas o formato está correto, adiciona mesmo assim
        validatedParticipants.push(jid);
      }
    }

    if (validatedParticipants.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No valid participants found. Please check if all phone numbers are valid WhatsApp users.",
        code: "INVALID_PARTICIPANTS",
        details: { invalidParticipants }
      });
    }

    // 4. Decidir provider ou Baileys direto para criação
    const useProviderForCreation = whatsapp?.channel === "whatsapp" && 
                                   (whatsapp?.provider === "whatsmeow" || 
                                    whatsapp?.provider === "meta" || 
                                    whatsapp?.provider === "metaapi" ||
                                    whatsapp?.provider === "cloudapi");

    let groupMetadata: IGroupMetadata;

    if (useProviderForCreation) {
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      if (provider.createGroup) {
        logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider, subject, participantsCount: validatedParticipants.length }, '📱 Criando grupo via provider');
        groupMetadata = await provider.createGroup(whatsapp.id, subject.trim(), validatedParticipants);
      } else {
        // Fallback para Baileys se método não implementado
        logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não implementa createGroup, usando Baileys');
        const wbot = getWbot(whatsapp.id);
        const baileysGroup = await wbot.groupCreate(subject.trim(), validatedParticipants);
        groupMetadata = convertBaileysGroupMetadata(baileysGroup);
      }
    } else {
      // Usar Baileys diretamente
      logger.info({ 
        whatsappId: whatsapp.id, 
        subject: subject.trim(), 
        participantsCount: validatedParticipants.length,
        participants: validatedParticipants 
      }, '📱 Criando grupo via Baileys');
      
      const wbot = getWbot(whatsapp.id);
      
      try {
        const baileysGroup = await wbot.groupCreate(subject.trim(), validatedParticipants);
        logger.info({ groupId: baileysGroup.id, subject: baileysGroup.subject }, '✅ Grupo criado com sucesso via Baileys');
        groupMetadata = convertBaileysGroupMetadata(baileysGroup);
      } catch (createError: any) {
        logger.error({ 
          error: createError?.message || createError,
          errorData: createError?.data,
          errorCode: createError?.code,
          errorStatus: createError?.status,
          participants: validatedParticipants,
          subject: subject.trim()
        }, '❌ Erro ao criar grupo via Baileys');
        throw createError;
      }
    }

    // 6. Adicionar descrição se fornecida
    if (description && description.trim()) {
      try {
        if (useProviderForCreation) {
          const provider = WhatsAppServiceFactory.getProvider(whatsapp);
          if (provider.updateGroupDescription) {
            await provider.updateGroupDescription(whatsapp.id, groupMetadata.id, description.trim());
          }
        } else {
          const wbot = getWbot(whatsapp.id);
          await wbot.groupUpdateDescription(groupMetadata.id, description.trim());
        }
        groupMetadata.desc = description.trim();
      } catch (descError: any) {
        logger.warn({ error: descError?.message || descError }, '⚠️ Erro ao definir descrição do grupo (não crítico)');
      }
    }

    // 7. Salvar grupo no banco de dados
    try {
      await CreateOrUpdateContactService({
        name: subject.trim(),
        number: groupMetadata.id.replace(/\D/g, ""),
        isGroup: true,
        companyId,
        remoteJid: groupMetadata.id,
        profilePicUrl: "",
        whatsappId: whatsapp.id, // ⚠️ IMPORTANTE: Sempre passar whatsapp.id
        channel: "whatsapp"
      });
    } catch (dbError: any) {
      logger.error({ error: dbError?.message || dbError }, '❌ Erro ao salvar grupo no banco (não crítico)');
    }

    return res.status(201).json({
      success: true,
      message: "Group created successfully",
      data: {
        groupId: groupMetadata.id,
        subject: groupMetadata.subject,
        description: groupMetadata.desc || "",
        participants: groupMetadata.participants,
        validParticipantsCount: validatedParticipants.length,
        invalidParticipantsCount: invalidParticipants.length,
        invalidParticipants: invalidParticipants.length > 0 ? invalidParticipants : undefined
      }
    });
  } catch (error: any) {
    const errorMessage = error?.message || String(error);
    const errorData = error?.data;
    const errorCode = error?.code || error?.statusCode || error?.output?.statusCode;
    const errorStatus = error?.status;
    
    logger.error({ 
      error: errorMessage,
      errorData,
      errorCode,
      errorStatus,
      errorFull: error,
      whatsappId: whatsapp.id,
      validatedParticipants,
      invalidParticipants
    }, '❌ Erro ao criar grupo');
    
    if (errorMessage?.includes('timeout') || errorMessage?.includes('Timeout')) {
      return res.status(408).json({
        success: false,
        error: "Request timeout: Group creation took too long. Please try again.",
        code: "TIMEOUT"
      });
    }
    
    // Tratar diferentes tipos de erro do WhatsApp
    if (errorMessage === 'bad-request' || errorMessage?.includes('bad-request') || errorCode === 400 || errorStatus === 400) {
      return res.status(400).json({
        success: false,
        error: "WhatsApp rejected the group creation. This can happen if:\n- One or more participants are not valid WhatsApp users\n- One or more participants have blocked you\n- The numbers are incorrectly formatted\n- WhatsApp rate limits have been exceeded",
        code: "BAD_REQUEST",
        details: {
          message: errorMessage,
          errorData,
          errorCode,
          errorStatus,
          participants: validatedParticipants.length > 0 ? validatedParticipants : undefined,
          invalidParticipants: invalidParticipants.length > 0 ? invalidParticipants : undefined,
          suggestion: "Try verifying each participant number individually using the /api/messages/check-number endpoint before creating the group"
        }
      });
    }
    
    if (errorMessage?.includes('not-authorized') || errorCode === 403 || errorStatus === 403) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to create groups. Please check your WhatsApp connection.",
        code: "NOT_AUTHORIZED"
      });
    }
    
    if (errorMessage?.includes('rate') || errorCode === 429 || errorStatus === 429) {
      return res.status(429).json({
        success: false,
        error: "Rate limit exceeded. Please wait before creating another group.",
        code: "RATE_LIMIT"
      });
    }
    
    throw new AppError(errorMessage || "Failed to create group", 500);
  }
};

/**
 * Listar grupos
 * GET /api/groups
 */
export const listGroups = async (req: Request, res: Response): Promise<Response> => {
  const { limit = 50, offset = 0 } = req.query;

  // 1. Validar token e buscar whatsapp
  const { whatsapp, companyId } = await getWhatsAppFromToken(req);

  try {
    // 2. Buscar grupos diretamente do WhatsApp (fonte primária)
    const useProviderForList = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow" || 
                        whatsapp?.provider === "meta" || 
                        whatsapp?.provider === "metaapi" ||
                        whatsapp?.provider === "cloudapi");

    let groupsMetadata: IGroupMetadata[] = [];

    if (useProviderForList) {
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      if (provider.listGroups) {
        logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '📱 Listando grupos via provider');
        groupsMetadata = await provider.listGroups(whatsapp.id);
      } else {
        logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não implementa listGroups, usando Baileys');
        const wbot = getWbot(whatsapp.id);
        const groups = await wbot.groupFetchAllParticipating();
        groupsMetadata = Object.values(groups).map(metadata => convertBaileysGroupMetadata(metadata));
      }
    } else {
      logger.info({ whatsappId: whatsapp.id }, '📱 Listando grupos via Baileys');
      const wbot = getWbot(whatsapp.id);
      const groups = await wbot.groupFetchAllParticipating();
      groupsMetadata = Object.values(groups).map(metadata => convertBaileysGroupMetadata(metadata));
    }

    // 3. Sincronizar com banco de dados e enriquecer
    const enrichedGroups = await Promise.all(
      groupsMetadata.map(async (metadata) => {
        try {
          // Buscar ou criar contato no banco
          let groupContact = await Contact.findOne({
            where: {
              remoteJid: metadata.id,
              whatsappId: whatsapp.id,
              companyId,
              isGroup: true
            }
          });

          if (!groupContact) {
            // Criar contato se não existir
            groupContact = await CreateOrUpdateContactService({
              name: metadata.subject || metadata.id.replace(/\D/g, ""),
              number: metadata.id.replace(/\D/g, ""),
              isGroup: true,
              companyId,
              remoteJid: metadata.id,
              profilePicUrl: "",
              whatsappId: whatsapp.id,
              channel: "whatsapp"
            });
          } else {
            // Atualizar nome se mudou
            if (groupContact.name !== metadata.subject) {
              await groupContact.update({ name: metadata.subject || groupContact.name });
            }
          }

          return {
            id: groupContact.id,
            contactId: groupContact.id,
            groupId: metadata.id,
            remoteJid: metadata.id,
            name: metadata.subject,
            subject: metadata.subject,
            description: metadata.desc,
            participants: metadata.participants,
            size: metadata.size || metadata.participants.length,
            creation: metadata.creation,
            owner: metadata.owner,
            profilePicUrl: groupContact.profilePicUrl,
            createdAt: groupContact.createdAt,
            updatedAt: groupContact.updatedAt
          };
        } catch (error: any) {
          logger.error({ error: error?.message || error, groupId: metadata.id }, '❌ Erro ao sincronizar grupo com banco');
          // Retornar dados básicos mesmo se falhar sincronização
          return {
            groupId: metadata.id,
            remoteJid: metadata.id,
            name: metadata.subject,
            subject: metadata.subject,
            description: metadata.desc,
            participants: metadata.participants,
            size: metadata.size || metadata.participants.length,
            creation: metadata.creation,
            owner: metadata.owner
          };
        }
      })
    );

    // 4. Aplicar paginação
    const limitNum = parseInt(limit as string, 10);
    const offsetNum = parseInt(offset as string, 10);
    const paginatedGroups = enrichedGroups.slice(offsetNum, offsetNum + limitNum);

    return res.status(200).json({
      success: true,
      data: paginatedGroups,
      total: enrichedGroups.length,
      limit: limitNum,
      offset: offsetNum,
      hasMore: offsetNum + limitNum < enrichedGroups.length
    });
  } catch (error: any) {
    logger.error({ error: error?.message || error, whatsappId: whatsapp.id }, '❌ Erro ao listar grupos');
    throw new AppError(error.message || "Failed to list groups", 500);
  }
};

/**
 * Buscar grupo por JID
 * GET /api/groups/:groupId
 */
export const getGroupMetadata = async (req: Request, res: Response): Promise<Response> => {
  const { groupId } = req.params;

  // 1. Validar token e buscar whatsapp
  const { whatsapp, companyId } = await getWhatsAppFromToken(req);

  // 2. Formatar groupId
  const { formattedId, error: formatError } = formatGroupId(groupId);
  if (formatError || !formattedId) {
    throw new AppError(`Invalid group ID format: ${formatError || "Unknown error"}`, 400);
  }

  try {
    // 3. Buscar no banco primeiro (opcional)
    const groupContact = await Contact.findOne({
      where: {
        remoteJid: formattedId,
        whatsappId: whatsapp.id, // ⚠️ IMPORTANTE: Filtrar por whatsappId
        companyId,
        isGroup: true
      }
    });

    // 4. Buscar metadados do WhatsApp
    const useProviderForMetadata = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow" || 
                        whatsapp?.provider === "meta" || 
                        whatsapp?.provider === "metaapi" ||
                        whatsapp?.provider === "cloudapi");

    let metadata: IGroupMetadata;

    if (useProviderForMetadata) {
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      if (provider.getGroupMetadata) {
        metadata = await provider.getGroupMetadata(whatsapp.id, formattedId);
      } else {
        throw new AppError("Group metadata not supported by this provider", 501);
      }
    } else {
      const wbot = getWbot(whatsapp.id);
      const baileysMetadata = await wbot.groupMetadata(formattedId);
      metadata = convertBaileysGroupMetadata(baileysMetadata);
    }

    return res.status(200).json({
      success: true,
      data: {
        originalId: groupId,
        groupId: formattedId,
        ...metadata,
        // Adicionar informações do banco se existir
        ...(groupContact ? {
          contactId: groupContact.id,
          contactName: groupContact.name,
          profilePicUrl: groupContact.profilePicUrl
        } : {})
      }
    });
  } catch (error: any) {
    logger.error({ error: error?.message || error, whatsappId: whatsapp.id, groupId: formattedId }, '❌ Erro ao buscar metadados do grupo');
    
    if (error.message?.includes('not-authorized') || error.message?.includes('not authorized')) {
      throw new AppError("Not authorized to access this group", 403);
    }
    
    if (error.message?.includes('item-not-found') || error.message?.includes('not found')) {
      throw new AppError("Group not found", 404);
    }
    
    throw new AppError(error.message || "Failed to get group metadata", 500);
  }
};

/**
 * Obter membros do grupo
 * GET /api/groups/:groupId/members
 */
export const getGroupMembers = async (req: Request, res: Response): Promise<Response> => {
  const { groupId } = req.params;

  // 1. Validar token e buscar whatsapp
  const { whatsapp } = await getWhatsAppFromToken(req);

  // 2. Formatar groupId
  const { formattedId, error: formatError } = formatGroupId(groupId);
  if (formatError || !formattedId) {
    throw new AppError(`Invalid group ID format: ${formatError || "Unknown error"}`, 400);
  }

  try {
    // 3. Buscar metadados (que incluem participantes)
    const useProviderForMembers = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow" || 
                        whatsapp?.provider === "meta" || 
                        whatsapp?.provider === "metaapi" ||
                        whatsapp?.provider === "cloudapi");

    let metadata: IGroupMetadata;

    if (useProviderForMembers) {
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      if (provider.getGroupMetadata) {
        metadata = await provider.getGroupMetadata(whatsapp.id, formattedId);
      } else {
        throw new AppError("Group metadata not supported by this provider", 501);
      }
    } else {
      const wbot = getWbot(whatsapp.id);
      const baileysMetadata = await wbot.groupMetadata(formattedId);
      metadata = convertBaileysGroupMetadata(baileysMetadata);
    }

    const admins = metadata.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');
    const regularMembers = metadata.participants.filter(p => !p.admin);

    return res.status(200).json({
      success: true,
      data: {
        originalId: groupId,
        groupId: formattedId,
        subject: metadata.subject || 'Unknown Group',
        description: metadata.desc || '',
        participants: metadata.participants.map(p => ({
          id: p.id,
          admin: p.admin,
          isSuperAdmin: p.admin === 'superadmin',
          isAdmin: p.admin === 'admin'
        })),
        admins: admins.map(p => ({
          id: p.id,
          admin: p.admin
        })),
        regularMembers: regularMembers.map(p => ({
          id: p.id
        })),
        total: metadata.participants.length,
        totalAdmins: admins.length,
        totalRegular: regularMembers.length
      }
    });
  } catch (error: any) {
    logger.error({ error: error?.message || error, whatsappId: whatsapp.id, groupId: formattedId }, '❌ Erro ao obter membros do grupo');
    
    if (error.message?.includes('not-authorized') || error.message?.includes('not authorized')) {
      throw new AppError("Not authorized to access this group", 403);
    }
    
    if (error.message?.includes('item-not-found') || error.message?.includes('not found')) {
      throw new AppError("Group not found", 404);
    }
    
    throw new AppError(error.message || "Failed to get group members", 500);
  }
};

/**
 * Gerenciar membros do grupo (adicionar, remover, promover, rebaixar)
 * PUT /api/groups/:groupId/members
 */
export const updateGroupMembers = async (req: Request, res: Response): Promise<Response> => {
  const { groupId } = req.params;
  const { action, participants } = req.body;

  // 1. Validar token e buscar whatsapp
  const { whatsapp } = await getWhatsAppFromToken(req);

  // 2. Validação de entrada
  const schema = Yup.object().shape({
    action: Yup.string()
      .required("Action is required")
      .oneOf(['add', 'remove', 'promote', 'demote'], "Action must be: add, remove, promote, or demote"),
    participants: Yup.array()
      .of(Yup.string().matches(/^\d+$/, "Invalid participant format. Only numbers allowed"))
      .required("Participants are required")
      .min(1, "At least 1 participant is required")
  });

  try {
    await schema.validate({ action, participants });
  } catch (err: any) {
    throw new AppError(err.message, 400);
  }

  // 3. Formatar groupId
  const { formattedId, error: formatError } = formatGroupId(groupId);
  if (formatError || !formattedId) {
    throw new AppError(`Invalid group ID format: ${formatError || "Unknown error"}`, 400);
  }

  try {
    // 4. Formatar participantes e verificar se existem no WhatsApp
    const validatedParticipants: string[] = [];
    const invalidParticipants: Array<{participant: string; error: string}> = [];

    // Decidir provider ou Baileys para verificação (não usado, apenas formato)
    const _useProviderUnused = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow" || 
                        whatsapp?.provider === "meta" || 
                        whatsapp?.provider === "metaapi" ||
                        whatsapp?.provider === "cloudapi");

    for (const participant of participants) {
      const { jid, error } = formatParticipant(participant);
      if (error || !jid) {
        invalidParticipants.push({
          participant: participant.toString(),
          error: error || "Unknown formatting error"
        });
        continue;
      }

      // Verificar se o número existe no WhatsApp (com timeout)
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout checking WhatsApp number')), 10000);
        });

        let exists = false;
        const useProviderForCheck = whatsapp?.channel === "whatsapp" && 
                                   (whatsapp?.provider === "whatsmeow" || 
                                    whatsapp?.provider === "meta" || 
                                    whatsapp?.provider === "metaapi" ||
                                    whatsapp?.provider === "cloudapi");
        if (useProviderForCheck) {
          const provider = WhatsAppServiceFactory.getProvider(whatsapp);
          if (provider.checkNumber) {
            const checkResult = await Promise.race([
              provider.checkNumber(whatsapp.id, jid.replace('@s.whatsapp.net', '')),
              timeoutPromise
            ]) as {exists: boolean; jid: string};
            exists = checkResult.exists;
          } else {
            // Se provider não suporta checkNumber, adicionar mesmo assim (confiar na validação do WhatsApp)
            exists = true;
          }
        } else {
          const wbot = getWbot(whatsapp.id);
          const checkResult = await Promise.race([
            wbot.onWhatsApp(jid),
            timeoutPromise
          ]) as Array<{exists: boolean; jid: string}>;
          exists = checkResult && checkResult.length > 0 && checkResult[0].exists;
        }

        if (exists) {
          validatedParticipants.push(jid);
          logger.debug({ participant, jid }, '✅ Participante válido no WhatsApp');
        } else {
          invalidParticipants.push({
            participant: participant.toString(),
            error: "Number not found on WhatsApp"
          });
          logger.warn({ participant, jid }, '❌ Participante não encontrado no WhatsApp');
        }
      } catch (checkError: any) {
        logger.warn({ participant, jid, error: checkError?.message || checkError }, '⚠️ Não foi possível verificar número, adicionando mesmo assim');
        // Se não conseguir verificar mas o formato está correto, adiciona mesmo assim
        validatedParticipants.push(jid);
      }
    }

    if (validatedParticipants.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No valid participants found. Please check if all phone numbers are valid WhatsApp users.",
        code: "INVALID_PARTICIPANTS",
        details: { invalidParticipants }
      });
    }

    // 5. Executar ação
    const useProviderForUpdate = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow" || 
                        whatsapp?.provider === "meta" || 
                        whatsapp?.provider === "metaapi" ||
                        whatsapp?.provider === "cloudapi");

    let result: any;

    if (useProviderForUpdate) {
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      if (provider.updateGroupParticipants) {
        logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider, action, participantsCount: validatedParticipants.length }, '📱 Atualizando participantes via provider');
        result = await provider.updateGroupParticipants(whatsapp.id, formattedId, validatedParticipants, action as any);
      } else {
        throw new AppError("Group participant management not supported by this provider", 501);
      }
    } else {
      logger.info({ whatsappId: whatsapp.id, action, participantsCount: validatedParticipants.length }, '📱 Atualizando participantes via Baileys');
      const wbot = getWbot(whatsapp.id);
      result = await wbot.groupParticipantsUpdate(formattedId, validatedParticipants, action as any);
    }

    return res.status(200).json({
      success: true,
      message: `Members ${action} operation completed`,
      data: {
        originalId: groupId,
        groupId: formattedId,
        action,
        participants: validatedParticipants,
        invalidParticipants: invalidParticipants.length > 0 ? invalidParticipants : undefined,
        result
      }
    });
  } catch (error: any) {
    logger.error({ error: error?.message || error, whatsappId: whatsapp.id, groupId: formattedId, action }, '❌ Erro ao atualizar membros do grupo');
    
    if (error.message?.includes('not-authorized') || error.message?.includes('not authorized')) {
      throw new AppError("Not authorized to perform this action on this group", 403);
    }
    
    if (error.message?.includes('item-not-found') || error.message?.includes('not found')) {
      throw new AppError("Group not found", 404);
    }
    
    throw new AppError(error.message || "Failed to update group members", 500);
  }
};

