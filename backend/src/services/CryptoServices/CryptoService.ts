import crypto from "crypto";
import logger from "../../utils/logger";

class NotFoundCryptoKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundCryptoKeyError";
  }
}

export default class CryptoService {
  private readonly secretKey: Buffer;

  constructor() {
    const secretKey = process.env.CRYPTO_SECRET_KEY;

    if (!secretKey) {
      throw new NotFoundCryptoKeyError("Secret key not found");
    }

    this.secretKey = Buffer.from(secretKey, "hex");
  }

  encrypt(data: string): string {
    if (!data) {
      return "";
    }

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", this.secretKey, iv);

    let encrypted = cipher.update(data, "utf8", "hex");
    encrypted += cipher.final("hex");

    return iv.toString("hex") + ":" + encrypted;
  }

  decrypt(encryptData: string): string {
    if (!encryptData || typeof encryptData !== "string") {
      logger.warn("Invalid encrypted data format, returning empty string");
      return "";
    }

    const [ivHex, encryptedText] = encryptData.split(":");

    if (!ivHex || !encryptedText) {
      logger.warn("Invalid encrypted data format, returning empty string");
      return "";
    }

    try {
      const iv = Buffer.from(ivHex, "hex");

      const decipher = crypto.createDecipheriv("aes-256-cbc", this.secretKey, iv);

      let decrypted = decipher.update(encryptedText, "hex", "utf8");
      decrypted += decipher.final("utf8");

      return decrypted;
    } catch (error) {
      logger.warn("Error decrypting data, returning empty string");
      return "";
    }
  }
}


