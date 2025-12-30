import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import CreateMessageService from "../MessageServices/CreateMessageService";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";

interface ISendTranscribeAudioMessageServiceProps {
  ticket: Ticket;
  isPrivate: boolean;
  message: Message;
  transcription: string;
}

export default async function SendTranscribeAudioMessageService({
  ticket,
  isPrivate,
  message,
  transcription
}: ISendTranscribeAudioMessageServiceProps) {
  const messageBody = `
*Transcrição da mensagem:*

${transcription}
  `.trim();

  if (isPrivate) {
    const wid = `PVT${ticket.updatedAt.toString().replace(/[^0-9]/g, "")}`;

    const messageData = {
      wid,
      ticketId: ticket.id,
      contactId: undefined,
      body: messageBody,
      fromMe: true,
      mediaType: "extendedTextMessage",
      read: true,
      quotedMsgId: message.id.toString(),
      ack: 2,
      remoteJid: ticket.contact?.remoteJid,
      participant: null,
      dataJson: null,
      ticketTrakingId: null,
      isPrivate: true
    };

    await CreateMessageService({
      messageData,
      companyId: ticket.companyId
    });
  } else {
    await SendWhatsAppMessage({
      body: messageBody,
      ticket,
      quotedMsg: message,
      vCard: undefined,
      isForwarded: false
    });
  }
}


