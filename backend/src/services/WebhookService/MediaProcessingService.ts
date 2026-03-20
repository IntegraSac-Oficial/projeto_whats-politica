import fs from "fs";
import path from "path";
import crypto from "crypto";
import { exec } from "child_process";
import { downloadMediaMessage } from "baileys";
import logger from "../../utils/logger";

interface MediaProcessingOptions {
  method: "base64" | "url";
  maxSize: number;
}

interface ProcessedMedia {
  type: "base64" | "url";
  data: string;
  mimeType: string;
  fileName: string;
  size: number;
  mediaSkipped?: boolean;
  skipReason?: string;
}

class MediaProcessingService {
  private tempDir: string;
  private tempUrls: Map<string, { filePath: string; expiresAt: Date }> =
    new Map();

  constructor() {
    this.tempDir = path.join(process.cwd(), "temp", "media");
    this.ensureTempDir();
    this.startCleanupInterval();
  }

  private ensureTempDir(): void {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  private startCleanupInterval(): void {
    setInterval(() => {
      this.cleanupExpiredFiles();
    }, 30 * 60 * 1000);
  }

  private cleanupExpiredFiles(): void {
    const now = new Date();
    for (const [id, { filePath, expiresAt }] of this.tempUrls.entries()) {
      if (now > expiresAt) {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          this.tempUrls.delete(id);
        } catch (error) {
          logger.error("Error cleaning up temp file:", error);
        }
      }
    }
  }

  private async convertAudioToMp3(inputBuffer: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const tempInput = path.join(this.tempDir, `in_${Date.now()}.tmp`);
      const tempOutput = path.join(this.tempDir, `out_${Date.now()}.mp3`);

      try {
        fs.writeFileSync(tempInput, inputBuffer);

        const cmd = `ffmpeg -i "${tempInput}" -vn -ar 44100 -ac 2 -b:a 192k "${tempOutput}" -y`;

        exec(cmd, (error, _stdout, stderr) => {
          try {
            if (fs.existsSync(tempInput)) fs.unlinkSync(tempInput);

            if (error) {
              logger.error("Audio conversion error:", stderr);
              reject(error);
              return;
            }

            if (!fs.existsSync(tempOutput)) {
              reject(new Error("Output file not created"));
              return;
            }

            const converted = fs.readFileSync(tempOutput);
            fs.unlinkSync(tempOutput);
            resolve(converted);
          } catch (e) {
            reject(e);
          }
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  private getExtensionFromMimeType(mimeType: string): string {
    const map: Record<string, string> = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/gif": ".gif",
      "image/webp": ".webp",
      "video/mp4": ".mp4",
      "video/webm": ".webm",
      "audio/mpeg": ".mp3",
      "audio/ogg": ".ogg",
      "audio/wav": ".wav",
      "application/pdf": ".pdf"
    };
    return map[mimeType] || ".bin";
  }

  async processMedia(
    message: any,
    options: MediaProcessingOptions
  ): Promise<ProcessedMedia | null> {
    try {
      const messageType = Object.keys(message.message || {})[0];
      const mediaMessage = message.message?.[messageType];

      const mediaTypes = [
        "imageMessage",
        "videoMessage",
        "audioMessage",
        "documentMessage"
      ];
      if (!mediaMessage || !mediaTypes.includes(messageType)) {
        return null;
      }

      const buffer = await downloadMediaMessage(
        message,
        "buffer",
        {},
        {
          logger: logger as any,
          reuploadRequest: (msg: any) => Promise.resolve(msg)
        }
      );

      if (!buffer) {
        logger.warn("Failed to download media for webhook");
        return null;
      }

      if ((buffer as Buffer).length > options.maxSize) {
        return {
          type: options.method,
          data: "",
          mimeType: mediaMessage.mimetype || "application/octet-stream",
          fileName: mediaMessage.fileName || `media_${Date.now()}`,
          size: (buffer as Buffer).length,
          mediaSkipped: true,
          skipReason: `File size ${(buffer as Buffer).length} exceeds max ${options.maxSize}`
        };
      }

      let mimeType = mediaMessage.mimetype || "application/octet-stream";
      let fileName = mediaMessage.fileName || `media_${Date.now()}`;
      let processedBuffer = buffer as Buffer;

      if (messageType === "audioMessage") {
        try {
          processedBuffer = await this.convertAudioToMp3(buffer as Buffer);
          mimeType = "audio/mpeg";
          fileName = fileName.replace(/\.[^/.]+$/, "") + ".mp3";
        } catch (e) {
          logger.warn("Audio conversion failed, using original:", e);
        }
      }

      if (options.method === "base64") {
        return {
          type: "base64",
          data: processedBuffer.toString("base64"),
          mimeType,
          fileName,
          size: processedBuffer.length
        };
      }

      // URL method
      const fileId = crypto.randomUUID();
      const ext =
        path.extname(fileName) || this.getExtensionFromMimeType(mimeType);
      const tempFileName = `${fileId}${ext}`;
      const filePath = path.join(this.tempDir, tempFileName);

      fs.writeFileSync(filePath, processedBuffer);

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      this.tempUrls.set(fileId, { filePath, expiresAt });

      const backendUrl =
        process.env.BACKEND_URL || "http://localhost:8080";
      const downloadUrl = `${backendUrl}/api/media/temp/${fileId}`;

      return {
        type: "url",
        data: downloadUrl,
        mimeType,
        fileName,
        size: processedBuffer.length
      };
    } catch (error) {
      logger.error("Error processing media for webhook:", error);
      return null;
    }
  }

  getTempFile(fileId: string): { filePath: string; exists: boolean } {
    const tempFile = this.tempUrls.get(fileId);
    if (!tempFile) {
      return { filePath: "", exists: false };
    }

    const { filePath, expiresAt } = tempFile;

    if (new Date() > expiresAt || !fs.existsSync(filePath)) {
      this.tempUrls.delete(fileId);
      return { filePath: "", exists: false };
    }

    return { filePath, exists: true };
  }
}

export default new MediaProcessingService();
