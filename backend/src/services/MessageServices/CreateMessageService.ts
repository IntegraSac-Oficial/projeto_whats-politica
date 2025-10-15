import { getIO } from "../../libs/socket";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import Queue from "../../models/Queue";
import Tag from "../../models/Tag";
import Ticket from "../../models/Ticket";
import User from "../../models/User";
import Whatsapp from "../../models/Whatsapp";
import ensureMonotonicCreatedAt from "../../helpers/ensureMonotonicCreatedAt";
import {
  applyGroupParticipantFallbackToMessage,
  extractGroupParticipantFallbackFromDataJson
} from "../../helpers/groupParticipantFallback";

interface MessageData {
  wid: string;
  ticketId: number;
  body: string;
  contactId?: number;
  fromMe?: boolean;
  read?: boolean;
  mediaType?: string;
  mediaUrl?: string;
  ack?: number;
  queueId?: number;
  channel?: string;
  ticketTrakingId?: number;
  isPrivate?: boolean;
  ticketImported?: any;
  isForwarded?: boolean;
  remoteJid?: string;
  participant?: string;
  dataJson?: string;
  createdAt?: Date | string;
}
interface Request {
  messageData: MessageData;
  companyId: number;
}

const CreateMessageService = async ({
  messageData,
  companyId
}: Request): Promise<Message> => {
  try {
    if (
      messageData &&
      (messageData.body === null ||
        messageData.body === undefined ||
        messageData.body === "null")
    ) {
      const mediaType = (messageData.mediaType || "").toLowerCase();
      messageData.body =
        mediaType === "contactmessage" || mediaType === "contactsarraymessage"
          ? "Contato"
          : "";
    }
  } catch {}
  try {
    if (messageData?.ticketId) {
      const safeCreatedAt = await ensureMonotonicCreatedAt(
        messageData.ticketId,
        messageData.createdAt as any
      );
      messageData.createdAt = safeCreatedAt as any;
    }
  } catch {}
  const existingMessage = await Message.findOne({
    where: {
      wid: messageData.wid,
      companyId: companyId
    },
    include: [
      "contact",
      {
        model: Ticket,
        as: "ticket",
        include: [
          {
            model: Contact,
            attributes: [
              "id",
              "name",
              "number",
              "email",
              "profilePicUrl",
              "acceptAudioMessage",
              "active",
              "urlPicture",
              "companyId"
            ],
            include: ["extraInfo", "tags"]
          },
          {
            model: Queue,
            attributes: ["id", "name", "color"]
          },
          {
            model: Whatsapp,
            attributes: ["id", "name", "groupAsTicket"]
          },
          {
            model: User,
            attributes: ["id", "name"]
          },
          {
            model: Tag,
            as: "tags",
            attributes: ["id", "name", "color"]
          }
        ]
      },
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      }
    ]
  });

  if (existingMessage) {
    let updated = false;
    if (messageData.ack && existingMessage.ack !== messageData.ack) {
      await existingMessage.update({ ack: messageData.ack });
      updated = true;
    }

    return existingMessage;
  }

  await Message.upsert({ ...messageData, companyId });

  const message = await Message.findOne({
    where: {
      wid: messageData.wid,
      companyId
    },
    include: [
      "contact",
      {
        model: Ticket,
        as: "ticket",
        include: [
          {
            model: Contact,
            attributes: [
              "id",
              "name",
              "number",
              "email",
              "profilePicUrl",
              "acceptAudioMessage",
              "active",
              "urlPicture",
              "companyId"
            ],
            include: ["extraInfo", "tags"]
          },
          {
            model: Queue,
            attributes: ["id", "name", "color"]
          },
          {
            model: Whatsapp,
            attributes: ["id", "name", "groupAsTicket"]
          },
          {
            model: User,
            attributes: ["id", "name"]
          },
          {
            model: Tag,
            as: "tags",
            attributes: ["id", "name", "color"]
          }
        ]
      },
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      }
    ]
  });

  const fallback = extractGroupParticipantFallbackFromDataJson(
    (message as any).dataJson
  );
  applyGroupParticipantFallbackToMessage(message, fallback);

  if (message.ticket.queueId !== null && message.queueId === null) {
    await message.update({ queueId: message.ticket.queueId });
  }

  if (message.isPrivate) {
    await message.update({ wid: `PVT${message.id}` });
  }

  if (!message) {
    throw new Error("ERR_CREATING_MESSAGE");
  }

  const io = getIO();

  if (!messageData?.ticketImported) {
    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "create",
      message,
      ticket: message.ticket,
      contact: message.ticket.contact
    });
  }

  return message;
};

export default CreateMessageService;
