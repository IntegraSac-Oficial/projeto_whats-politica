import fs from "fs";
import AppError from "../../errors/AppError";
import Ticket from "../../models/Ticket";
import { sendAttachmentFromUrl } from "./graphAPI";
import { formatMediaLastMessage } from "../../helpers/mediaTypeHelper";

interface Request {
  ticket: Ticket;
  media?: Express.Multer.File;
  body?: string;
  url?: string;
}

export const typeAttachment = (media: Express.Multer.File) => {
  if (media.mimetype.includes("image")) {
    return "image";
  }
  if (media.mimetype.includes("video")) {
    return "video";
  }
  if (media.mimetype.includes("audio")) {
    return "audio";
  }

  return "file";
};

export const sendFacebookMessageMedia = async ({
  media,
  ticket,
  body
}: Request): Promise<any> => {
  try {
    const type = typeAttachment(media);

    const domain = `${process.env.BACKEND_URL}/public/company${ticket.companyId}/${media.filename}`;

    const sendMessage = await sendAttachmentFromUrl(
      ticket.contact.number,
      domain,
      type,
      ticket.whatsapp.facebookUserToken
    );

    const formattedLastMessage = formatMediaLastMessage(
      media.mimetype || `${type}/unknown`,
      media.filename,
      body
    );

    await ticket.update({ lastMessage: formattedLastMessage });

    fs.unlinkSync(media.path);

    return sendMessage;
  } catch (err) {
    throw new AppError("ERR_SENDING_FACEBOOK_MSG");
  }
};

export const sendFacebookMessageMediaExternal = async ({
  url,
  ticket,
  body
}: Request): Promise<any> => {
  try {
    const type = "image";

    const sendMessage = await sendAttachmentFromUrl(
      ticket.contact.number,
      url,
      type,
      ticket.whatsapp.facebookUserToken
    );

    const randomName = Math.random().toString(36).substring(7);
    const filename = `${randomName}.jpg`;

    const formattedLastMessage = formatMediaLastMessage(
      `${type}/jpeg`,
      filename,
      body
    );

    await ticket.update({ lastMessage: formattedLastMessage });

    return sendMessage;
  } catch (err) {
    throw new AppError("ERR_SENDING_FACEBOOK_MSG");
  }
};

export const sendFacebookMessageFileExternal = async ({
  url,
  ticket,
  body
}: Request): Promise<any> => {
  try {
    const type = "file";

    const sendMessage = await sendAttachmentFromUrl(
      ticket.contact.number,
      url,
      type,
      ticket.whatsapp.facebookUserToken
    );

    const randomName = Math.random().toString(36).substring(7);
    const filename = `${randomName}.pdf`;

    const formattedLastMessage = formatMediaLastMessage(
      "application/pdf",
      filename,
      body
    );

    await ticket.update({ lastMessage: formattedLastMessage });

    return sendMessage;
  } catch (err) {
    throw new AppError("ERR_SENDING_FACEBOOK_MSG");
  }
};
