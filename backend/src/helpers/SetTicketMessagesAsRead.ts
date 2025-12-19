import { proto, WASocket } from "baileys";
import cacheLayer from "../libs/cache";
import { getIO } from "../libs/socket";
import Message from "../models/Message";
import Ticket from "../models/Ticket";
import logger from "../utils/logger";
import GetTicketWbot from "./GetTicketWbot";
import ShowWhatsAppService from "../services/WhatsappService/ShowWhatsAppService";

const SetTicketMessagesAsRead = async (ticket: Ticket): Promise<void> => {
  // Verificar se há mensagens não lidas
  if (ticket.unreadMessages <= 0) {
    return;
  }

  // Verificar se o ticket está em status válido
  if (!["open", "group"].includes(ticket.status)) {
    return;
  }

  try {
    // Se for WhatsApp, marcar como lida no WhatsApp também
    if (ticket.channel === "whatsapp" && ticket.whatsappId) {
      const whatsapp = await ShowWhatsAppService(
        ticket.whatsappId,
        ticket.companyId
      );

      if (whatsapp && whatsapp.status === "CONNECTED") {
        // Verificar se usa provider (somente WhatsMeow)
        const { WhatsAppServiceFactory } = await import("../services/WhatsappService/WhatsAppServiceFactory");
        const useProvider = whatsapp?.channel === "whatsapp" && 
                           whatsapp?.provider === "whatsmeow";
        
        let wbot: any;
        let provider: any;
        
        if (useProvider) {
          provider = WhatsAppServiceFactory.getProvider(whatsapp);
          // WhatsMeow não tem readMessages ainda, então apenas atualizar no banco
          // TODO: Implementar readMessages no WhatsMeowProvider quando disponível
        } else {
          wbot = await GetTicketWbot(ticket);
        }
        
        // no baileys temos que marcar cada mensagem como lida
        // não o chat inteiro como é feito no legacy
        const getJsonMessage = await Message.findAll({
          where: {
            ticketId: ticket.id,
            fromMe: false,
            read: false
          },
          order: [["createdAt", "DESC"]]
        });

        if (getJsonMessage.length > 0) {
          if (wbot && !useProvider) {
            // Usar Baileys para marcar como lida
            getJsonMessage.forEach(async message => {
              const msg: proto.IWebMessageInfo = JSON.parse(message.dataJson);
              if (
                msg.key &&
                msg.key.fromMe === false &&
                !ticket.isBot &&
                (ticket.userId || ticket.isGroup)
              ) {
                await wbot.readMessages([msg.key]);
              }
            });
          }
          // Para WhatsMeow, apenas atualizar no banco (já feito abaixo)
        }
      }
    }

    // Para todos os canais (WhatsApp, webchat, etc), marcar mensagens como lidas no banco
    await Message.update(
      { read: true },
      {
        where: {
          ticketId: ticket.id,
          read: false
        }
      }
    );

    // Zerar contador de mensagens não lidas
    await ticket.update({ unreadMessages: 0 }, { silent: true });
    await cacheLayer.set(`contacts:${ticket.contactId}:unreads`, "0");

    // Emitir evento Socket.IO para atualizar frontend
    const io = getIO();
    io.of(ticket.companyId.toString())
      .emit(`company-${ticket.companyId}-ticket`, {
        action: "updateUnread",
        ticketId: ticket.id
      });

    logger.info(
      `✅ Mensagens marcadas como lidas: ticket ${ticket.id}, canal ${ticket.channel}`
    );
  } catch (err) {
    logger.warn(
      `Could not mark messages as read. Maybe whatsapp session disconnected? Err: ${err}`
    );
  }
};

export default SetTicketMessagesAsRead;
