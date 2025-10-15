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
import path from "path";
import { verifyMessage } from "./wbotMessageListener";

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

const wbotMonitor = async (
  wbot: Session,
  whatsapp: Whatsapp,
  companyId: number
): Promise<void> => {
  try {
    wbot.ws.on("CB:call", async (node: BinaryNode) => {
      const content = node.content[0] as any;

      await new Promise(r => setTimeout(r, i * 650));
      i++;

      if (content.tag === "terminate" && !node.attrs.from.includes("@call")) {
        const settings = await CompaniesSettings.findOne({
          where: { companyId }
        });

        const number = node.attrs.from.split(":")[0].replace(/\D/g, "");

        const contact = await Contact.findOne({
          where: { companyId, number }
        });

        if (!contact) return;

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

        if (!ticket) return;

        if (
          settings.acceptCallWhatsapp === "enabled" &&
          settings.AcceptCallWhatsappMessage &&
          !(wbot as any).__paused
        ) {
          const sentMessage = await wbot.sendMessage(node.attrs.from, {
            text: `\u200e${settings.AcceptCallWhatsappMessage}`
          });

          await verifyMessage(sentMessage, ticket, contact);
        } else {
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
