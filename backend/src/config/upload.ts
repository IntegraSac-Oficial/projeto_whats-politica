import path from "path";
import multer from "multer";
import fs from "fs";
import Whatsapp from "../models/Whatsapp";
import { isEmpty, isNil } from "lodash";
import logger from "../utils/logger";

// Em produção (Docker), usar caminho absoluto /backend/public (volume mount).
// Em dev, resolver relativo ao __dirname como fallback.
const publicFolder = process.env.NODE_ENV === "production"
  ? "/backend/public"
  : path.resolve(__dirname, "..", "..", "public");

if (!fs.existsSync(publicFolder)) {
  fs.mkdirSync(publicFolder, { recursive: true });
  logger.info("Created public folder");
}

const schedulesFolder = path.resolve(publicFolder, "schedules");
if (!fs.existsSync(schedulesFolder)) {
  fs.mkdirSync(schedulesFolder, { recursive: true });
}

export default {
  directory: publicFolder,
  storage: multer.diskStorage({
    destination: async function (req, file, cb) {
      let companyId;
      companyId = req.user?.companyId;
      const { typeArch, fileId } = req.body;

      const isScheduleUpload =
        req.originalUrl.includes("/schedules/") &&
        req.originalUrl.includes("/media-upload");

      if (companyId === undefined && isNil(companyId) && isEmpty(companyId)) {
        const authHeader = req.headers.authorization;
        const [, token] = authHeader.split(" ");
        const whatsapp = await Whatsapp.findOne({ where: { token } });
        companyId = whatsapp.companyId;
      }

      let folder;

      if (isScheduleUpload) {
        const companyDir = path.resolve(publicFolder, `company${companyId}`);
        folder = path.resolve(companyDir, "schedules");

        if (!fs.existsSync(companyDir)) {
          fs.mkdirSync(companyDir, { recursive: true });
        }
      } else if (
        typeArch &&
        typeArch !== "announcements" &&
        typeArch !== "logo"
      ) {
        folder = path.resolve(
          publicFolder,
          `company${companyId}`,
          typeArch,
          fileId ? fileId : ""
        );
      } else if (typeArch && typeArch === "announcements") {
        folder = path.resolve(publicFolder, typeArch);
      } else if (typeArch === "logo") {
        folder = path.resolve(publicFolder);
      } else {
        folder = path.resolve(publicFolder, `company${companyId}`);
      }

      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        fs.chmodSync(folder, 0o777);
      }
      return cb(null, folder);
    },
    filename(req, file, cb) {
      const { typeArch } = req.body;
      const isScheduleUpload =
        req.originalUrl.includes("/schedules/") &&
        req.originalUrl.includes("/media-upload");

      const fileName =
        typeArch && typeArch !== "announcements" && !isScheduleUpload
          ? file.originalname.replace("/", "-").replace(/ /g, "_")
          : new Date().getTime() +
            "_" +
            file.originalname.replace("/", "-").replace(/ /g, "_");

      return cb(null, fileName);
    }
  })
};
