import express from "express";
import fs from "fs";
import path from "path";
import MediaProcessingService from "../services/WebhookService/MediaProcessingService";
import logger from "../utils/logger";

const mediaRoutes = express.Router();

mediaRoutes.get("/temp/:fileId", (req, res) => {
  try {
    const { fileId } = req.params;

    if (!fileId || !/^[a-f0-9-]{36}$/i.test(fileId)) {
      return res.status(400).json({ error: "Invalid file ID" });
    }

    const { filePath, exists } = MediaProcessingService.getTempFile(fileId);

    if (!exists) {
      return res.status(404).json({ error: "File not found or expired" });
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".gif": "image/gif",
      ".webp": "image/webp",
      ".mp4": "video/mp4",
      ".webm": "video/webm",
      ".mp3": "audio/mpeg",
      ".ogg": "audio/ogg",
      ".wav": "audio/wav",
      ".pdf": "application/pdf"
    };

    const contentType = mimeTypes[ext] || "application/octet-stream";

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${path.basename(filePath)}"`
    );
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const fileStream = fs.createReadStream(filePath);

    fileStream.on("error", error => {
      logger.error("Error streaming temp media file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error reading file" });
      }
    });

    fileStream.pipe(res);
  } catch (error) {
    logger.error("Error serving temp media file:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default mediaRoutes;
