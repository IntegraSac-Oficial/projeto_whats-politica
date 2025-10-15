import { WAMessage } from "baileys";
import { cloneDeep, isObjectLike } from "lodash";
import Message from "../models/Message";

const unwrapMessageContent = (message: any): any => {
  if (!message) {
    return undefined;
  }

  if (message.ephemeralMessage?.message) {
    return unwrapMessageContent(message.ephemeralMessage.message);
  }

  if (message.viewOnceMessage?.message) {
    return unwrapMessageContent(message.viewOnceMessage.message);
  }

  if (message.viewOnceMessageV2?.message) {
    return unwrapMessageContent(message.viewOnceMessageV2.message);
  }

  if (message.documentWithCaptionMessage?.message) {
    return unwrapMessageContent(message.documentWithCaptionMessage.message);
  }

  return message;
};

const ensureConversationFallback = (
  messageContent: any,
  source: Message
): any => {
  if (messageContent) {
    return messageContent;
  }

  if (source.body) {
    return { conversation: source.body };
  }

  return undefined;
};

const sanitizeKey = (rawKey: any, source: Message): any => {
  if (!rawKey) {
    return undefined;
  }

  const key = { ...rawKey };

  if (!key.remoteJid && source.remoteJid) {
    key.remoteJid = source.remoteJid;
  }

  if (!key.participant && source.participant) {
    key.participant = source.participant;
  }

  if (typeof key.fromMe === "undefined" && typeof source.fromMe === "boolean") {
    key.fromMe = source.fromMe;
  }

  return key;
};

export const buildQuotedMessage = (
  storedMessage: Message | null
): WAMessage | undefined => {
  if (!storedMessage?.dataJson) {
    return undefined;
  }

  let parsedMessage: any;

  try {
    parsedMessage = JSON.parse(storedMessage.dataJson);
  } catch (err) {
    return undefined;
  }

  if (!isObjectLike(parsedMessage)) {
    return undefined;
  }

  const key = sanitizeKey(parsedMessage.key, storedMessage);
  const messageContent = ensureConversationFallback(
    unwrapMessageContent(cloneDeep(parsedMessage.message)),
    storedMessage
  );

  if (!key || !messageContent) {
    return undefined;
  }

  const quotedMessage: WAMessage = {
    ...parsedMessage,
    key,
    message: messageContent
  };

  return quotedMessage;
};

export default buildQuotedMessage;
