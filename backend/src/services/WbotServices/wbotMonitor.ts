import {
  WASocket,
  BinaryNode,
  Contact as BContact,
  isJidBroadcast,
  isJidStatusBroadcast,
  isJidUser
} from "baileys";
import * as Sentry from "@sentry/node";
import fs from "fs";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Whatsapp from "../../models/Whatsapp";
import logger from "../../utils/logger";
import createOrUpdateBaileysService from "../BaileysServices/CreateOrUpdateBaileysService";
import CreateMessageService from "../MessageServices/CreateMessageService";
import CompaniesSettings from "../../models/CompaniesSettings";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import path from "path";
import { verifyMessage } from "./wbotMessageListener";
import DispatchBaileysWebhookService from "../WebhookService/DispatchBaileysWebhookService";

let i = 0;

setInterval(() => {
  i = 0;
}, 5000);

type Session = WASocket & {
  id?: number;
};

interface IContact {
  contacts: BContact[];
}

// Cache para armazenar caller_pn das chamadas (call-id -> caller_pn)
const callCallerPnCache = new Map<string, string>();

// Limpar cache de chamadas antigas a cada 5 minutos
setInterval(() => {
  callCallerPnCache.clear();
}, 5 * 60 * 1000);

const wbotMonitor = async (
  wbot: Session,
  whatsapp: Whatsapp,
  companyId: number
): Promise<void> => {
  try {
    wbot.ws.on("CB:call", async (node: BinaryNode) => {
      try {
        logger.info({
          companyId,
          whatsappId: wbot.id,
          nodeAttrs: node?.attrs,
          contentLength: node?.content?.length
        }, "📞 CB:call evento recebido");

        // Verificar se node.content existe
        if (!node?.content || !node.content[0]) {
          logger.warn({ companyId, node }, "📞 CB:call: node.content vazio ou inválido");
          return;
        }

        const content = node.content[0] as any;

        logger.info({
          companyId,
          contentTag: content?.tag,
          contentAttrs: content?.attrs,
          from: node?.attrs?.from
        }, "📞 CB:call conteúdo do evento");

        await new Promise(r => setTimeout(r, i * 650));
        i++;

        // Detectar chamada recebida (offer) e rejeitar automaticamente
        if (content.tag === "offer" && !node.attrs.from.includes("@call")) {
          const callId = content.attrs["call-id"];
          const callerPn = content.attrs["caller_pn"];
          
          // Armazenar caller_pn no cache para usar no terminate
          if (callId && callerPn) {
            callCallerPnCache.set(callId, callerPn);
            logger.info({ companyId, callId, callerPn }, "📞 caller_pn armazenado no cache");
          }
          
          const settings = await CompaniesSettings.findOne({
            where: { companyId }
          });

          if (settings?.acceptCallWhatsapp === "enabled" && !(wbot as any).__paused) {
            logger.info({ companyId, from: node.attrs.from }, "📞 Rejeitando chamada automaticamente");

            try {
              const callFrom = node.attrs.from;

              // Enviar rejeição da chamada
              await wbot.sendNode({
                tag: "call",
                attrs: {
                  to: callFrom,
                  id: wbot.generateMessageTag()
                },
                content: [
                  {
                    tag: "reject",
                    attrs: {
                      "call-id": callId,
                      "call-creator": callFrom,
                      "count": "0"
                    },
                    content: undefined
                  }
                ]
              });

              logger.info({ companyId, callId, callFrom }, "📞 Chamada rejeitada com sucesso");
            } catch (rejectErr) {
              logger.error({ companyId, error: rejectErr }, "📞 Erro ao rejeitar chamada");
            }
          }
        }

        if (content.tag === "terminate" && !node.attrs.from.includes("@call")) {
          logger.info({ companyId, from: node.attrs.from }, "📞 Chamada terminada detectada");

          const settings = await CompaniesSettings.findOne({
            where: { companyId }
          });

          if (!settings) {
            logger.warn({ companyId }, "📞 CB:call: CompaniesSettings não encontrado");
            return;
          }

          logger.info({
            companyId,
            acceptCallWhatsapp: settings.acceptCallWhatsapp,
            hasMessage: !!settings.AcceptCallWhatsappMessage
          }, "📞 Settings carregadas");

          // Buscar caller_pn do cache usando call-id
          const callId = content.attrs?.["call-id"];
          const cachedCallerPn = callId ? callCallerPnCache.get(callId) : null;
          
          // Usar caller_pn do cache (do offer), senão tentar do content, senão usar from (LID)
          // caller_pn vem no formato "557592314744@s.whatsapp.net"
          const callerPn = cachedCallerPn || content.attrs?.["caller_pn"] || null;
          
          // Se não temos o caller_pn real, não processar para evitar criar contato com LID
          if (!callerPn) {
            logger.warn({
              companyId,
              callId,
              from: node.attrs.from
            }, "📞 caller_pn não encontrado no cache, ignorando terminate");
            return;
          }
          
          const number = callerPn.split("@")[0].split(":")[0].replace(/\D/g, "");
          
          // Remover do cache após usar
          if (callId) {
            callCallerPnCache.delete(callId);
          }
          
          logger.info({
            companyId,
            callId,
            callerPn,
            extractedNumber: number,
            from: node.attrs.from
          }, "📞 Extraindo número do chamador");

          // Buscar ou criar contato
          let contact = await Contact.findOne({
            where: { companyId, number }
          });

          // Se contato não existe, criar um novo
          if (!contact) {
            logger.info({ companyId, number }, "📞 Contato não encontrado, criando novo...");
            
            try {
              contact = await CreateOrUpdateContactService({
                name: number,
                number: number,
                isGroup: false,
                companyId,
                channel: "whatsapp",
                whatsappId: wbot.id
              });
              
              logger.info({ companyId, contactId: contact.id, number }, "📞 Novo contato criado");
            } catch (err) {
              logger.error({ companyId, number, err }, "📞 Erro ao criar contato");
              return;
            }
          }

          const [ticket] = await Ticket.findOrCreate({
            where: {
              contactId: contact.id,
              whatsappId: wbot.id,
              status: ["open", "pending", "nps", "lgpd"],
              companyId
            },
            defaults: {
              companyId,
              contactId: contact.id,
              whatsappId: wbot.id,
              isGroup: contact.isGroup,
              status: "pending"
            }
          });

          if (!ticket) {
            logger.warn({ companyId, contactId: contact.id }, "📞 Não foi possível criar/encontrar ticket");
            return;
          }

          logger.info({
            companyId,
            ticketId: ticket.id,
            acceptCallWhatsapp: settings.acceptCallWhatsapp,
            isPaused: (wbot as any).__paused
          }, "📞 Ticket encontrado/criado, verificando se deve enviar mensagem");

          // Dispatch webhook externo para call
          try {
            DispatchBaileysWebhookService({
              eventType: "call",
              companyId,
              whatsappId: wbot.id as number,
              data: {
                callId: content.attrs?.["call-id"],
                from: callerPn,
                type: "missed",
                timestamp: new Date().toISOString()
              }
            }).catch(() => {});
          } catch (e) {}

          if (
            settings.acceptCallWhatsapp === "enabled" &&
            settings.AcceptCallWhatsappMessage &&
            !(wbot as any).__paused
          ) {
            try {
              // Usar o número real no formato correto para enviar mensagem
              const messageDestination = `${number}@s.whatsapp.net`;
              
              logger.info({
                companyId,
                ticketId: ticket.id,
                to: messageDestination,
                originalFrom: node.attrs.from,
                message: settings.AcceptCallWhatsappMessage.substring(0, 50)
              }, "📞 Enviando mensagem de rejeição de chamada");

              const sentMessage = await wbot.sendMessage(messageDestination, {
                text: `\u200e${settings.AcceptCallWhatsappMessage}`
              });

              await verifyMessage(sentMessage, ticket, contact);

              logger.info({
                companyId,
                ticketId: ticket.id,
                messageId: sentMessage?.key?.id
              }, "📞 Mensagem de rejeição enviada com sucesso");
            } catch (sendErr) {
              logger.error({
                companyId,
                ticketId: ticket.id,
                error: sendErr
              }, "📞 Erro ao enviar mensagem de rejeição");
            }
          } else {
            logger.info({
              companyId,
              ticketId: ticket.id,
              reason: !settings.acceptCallWhatsapp ? "disabled" : 
                      !settings.AcceptCallWhatsappMessage ? "no message" : 
                      (wbot as any).__paused ? "paused" : "unknown"
            }, "📞 Registrando chamada perdida (sem envio de mensagem)");

            const date = new Date();
            const hours = String(date.getHours()).padStart(2, "0");
            const minutes = String(date.getMinutes()).padStart(2, "0");
            const body = `Chamada de voz/vídeo perdida às ${hours}:${minutes}`;

            const messageData = {
              wid: content.attrs["call-id"],
              ticketId: ticket.id,
              contactId: contact.id,
              body,
              fromMe: false,
              mediaType: "call_log",
              read: true,
              quotedMsgId: null,
              ack: 1
            };

            await ticket.update({
              lastMessage: body
            });

            if (ticket.status === "closed") {
              await ticket.update({
                status: "pending"
              });
            }

            return CreateMessageService({ messageData, companyId });
          }
        }
      } catch (callErr) {
        logger.error({
          companyId,
          whatsappId: wbot.id,
          error: callErr
        }, "📞 Erro ao processar evento CB:call");
        Sentry.captureException(callErr);
      }
    });

    wbot.ev.on("contacts.upsert", async (contacts: BContact[]) => {
      const filteredContacts: any[] = [];

      try {
        await Promise.all(
          contacts.map(async contact => {
            if (
              !isJidBroadcast(contact.id) &&
              !isJidStatusBroadcast(contact.id) &&
              isJidUser(contact.id)
            ) {
              const contactArray = {
                id: contact.id,
                name: contact.name
                  ? cleanStringForJSON(contact.name)
                  : contact.id.split("@")[0].split(":")[0]
              };
              filteredContacts.push(contactArray);
            }
          })
        );

        const publicFolder = path.resolve(
          __dirname,
          "..",
          "..",
          "..",
          "public"
        );
        if (!fs.existsSync(path.join(publicFolder, `company${companyId}`))) {
          fs.mkdirSync(path.join(publicFolder, `company${companyId}`), {
            recursive: true
          });
          fs.chmodSync(path.join(publicFolder, `company${companyId}`), 0o777);
        }
        const contactJson = path.join(
          publicFolder,
          `company${companyId}`,
          "contactJson.txt"
        );
        if (fs.existsSync(contactJson)) {
          await fs.unlinkSync(contactJson);
        }

        await fs.promises.writeFile(
          contactJson,
          JSON.stringify(filteredContacts, null, 2)
        );
      } catch (err) {
        Sentry.captureException(err);
        logger.error(`Erro contacts.upsert: ${JSON.stringify(err)}`);
      }

      try {
        if (filteredContacts.length > 0) {
          await createOrUpdateBaileysService({
            whatsappId: whatsapp.id,
            contacts: filteredContacts
          });
        } else {
          console.warn("Nenhum contato para atualizar.");
        }
      } catch (err) {
        logger.error(err);
      }
    });
  } catch (err) {
    Sentry.captureException(err);
    logger.error(err);
  }
};

function cleanStringForJSON(str: string): string {
  // Remove caracteres de controle, ", \ e '
  return str.replace(/[\x00-\x1F"\\']/g, "");
}

export default wbotMonitor;
