import Contact from "../models/Contact";
import Message from "../models/Message";

export interface GroupParticipantFallback {
  name: string;
  number: string;
  jid: string;
}

const FALLBACK_KEY = "__groupParticipantFallback";

export const sanitizeNumber = (value: string): string =>
  (value || "").replace(/\D/g, "");

export const setGroupParticipantFallbackOnContact = (
  contact: Contact | undefined,
  fallback: GroupParticipantFallback
): void => {
  if (!contact || typeof (contact as any).setDataValue !== "function") {
    return;
  }

  (contact as any).setDataValue("groupParticipantFallback", {
    ...fallback,
    number: sanitizeNumber(fallback.number) || sanitizeNumber(fallback.jid),
    jid: fallback.jid
  });
};

export const getGroupParticipantFallbackFromContact = (
  contact?: Contact
): GroupParticipantFallback | undefined => {
  if (!contact || typeof (contact as any).getDataValue !== "function") {
    return undefined;
  }

  const raw = (contact as any).getDataValue("groupParticipantFallback");

  if (!raw) {
    return undefined;
  }

  const jid: string = raw.jid || "";
  const number = raw.number ? String(raw.number) : sanitizeNumber(jid);
  const name = raw.name || number || jid;

  return {
    name,
    number,
    jid
  };
};

export const serializeMessageWithFallback = (
  message: Record<string, any>,
  fallback?: GroupParticipantFallback
): string => {
  if (!fallback) {
    return JSON.stringify(message);
  }

  try {
    (message as any)[FALLBACK_KEY] = fallback;
    return JSON.stringify(message);
  } catch (err) {
    try {
      const safeCopy = JSON.parse(JSON.stringify(message));
      safeCopy[FALLBACK_KEY] = fallback;
      return JSON.stringify(safeCopy);
    } catch (nestedErr) {
      return JSON.stringify(message);
    }
  } finally {
    try {
      delete (message as any)[FALLBACK_KEY];
    } catch {}
  }
};

export const extractGroupParticipantFallbackFromDataJson = (
  dataJson?: string
): GroupParticipantFallback | undefined => {
  if (!dataJson) return undefined;

  try {
    const parsed = JSON.parse(dataJson);
    const raw = parsed?.[FALLBACK_KEY];

    if (!raw || typeof raw !== "object") {
      return undefined;
    }

    const jid: string = raw.jid || "";
    const number = raw.number ? String(raw.number) : sanitizeNumber(jid);
    const name = raw.name || number || jid;

    return {
      name,
      number,
      jid
    };
  } catch {
    return undefined;
  }
};

export const applyGroupParticipantFallbackToMessage = (
  message: Message | any,
  fallback?: GroupParticipantFallback
): void => {
  if (!fallback) return;

  const normalizedNumber =
    sanitizeNumber(fallback.number) || sanitizeNumber(fallback.jid);
  const displayName = fallback.name || normalizedNumber || fallback.jid;

  try {
    if (typeof message.setDataValue === "function") {
      message.setDataValue("contact", {
        id: null,
        name: displayName,
        number: normalizedNumber
      });
      message.setDataValue("groupParticipantFallback", {
        ...fallback,
        number: normalizedNumber,
        name: displayName
      });
    } else {
      message.contact = {
        id: null,
        name: displayName,
        number: normalizedNumber
      };
      message.groupParticipantFallback = {
        ...fallback,
        number: normalizedNumber,
        name: displayName
      };
    }
  } catch {
    // ignore
  }
};
