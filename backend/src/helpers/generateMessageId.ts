import { randomBytes } from "crypto";

export const generateMessageId = (): string => {
  return "3EB0" + randomBytes(18).toString("hex").toUpperCase();
};

export default generateMessageId;
