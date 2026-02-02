import { proto } from "baileys";
import {
  AuthenticationCreds,
  AuthenticationState,
  SignalDataTypeMap
} from "baileys";
import { initAuthCreds } from "baileys";
import { BufferJSON } from "baileys";
import cacheLayer from "../libs/cache";
import Whatsapp from "../models/Whatsapp";
import path from "path";
import { promises as fs } from "fs";
import logger from "../utils/logger";

export const useMultiFileAuthState = async (
  whatsapp: Whatsapp
): Promise<{ state: AuthenticationState; saveCreds: () => Promise<void> }> => {
  const baseDir = process.env.SESSIONS_DIR; // Só salva local se definir
  const sessionDir = baseDir ? path.join(baseDir, String(whatsapp.id)) : "";

  const ensureDir = async () => {
    if (!baseDir) return;
    try {
      await fs.mkdir(sessionDir, { recursive: true });
    } catch {}
  };

  const writeData = async (data: any, file: string) => {
    try {
      await cacheLayer.set(
        `sessions:${whatsapp.id}:${file}`,
        JSON.stringify(data, BufferJSON.replacer)
      );
      if (baseDir) {
        try {
          await ensureDir();
          const filePath = path.join(sessionDir, `${file}.json`);
          await fs.writeFile(
            filePath,
            JSON.stringify(data, BufferJSON.replacer)
          );
        } catch {}
      }
    } catch (error) {
      logger.error("[useMultiFileAuthState] Erro ao escrever dados:", error);
      return null;
    }
  };

  const readData = async (file: string) => {
    try {
      const data = await cacheLayer.get(`sessions:${whatsapp.id}:${file}`);
      if (typeof data === "string") {
        return JSON.parse(data, BufferJSON.reviver);
      }
      if (baseDir) {
        try {
          const filePath = path.join(sessionDir, `${file}.json`);
          const disk = await fs.readFile(filePath, "utf-8");
          await cacheLayer.set(`sessions:${whatsapp.id}:${file}`, disk);
          return JSON.parse(disk, BufferJSON.reviver);
        } catch {}
      }
      return null;
    } catch (error) {
      return null;
    }
  };

  const removeData = async (file: string) => {
    try {
      await cacheLayer.del(`sessions:${whatsapp.id}:${file}`);
      if (baseDir) {
        try {
          const filePath = path.join(sessionDir, `${file}.json`);
          await fs.rm(filePath, { force: true });
        } catch {}
      }
    } catch {}
  };

  const creds: AuthenticationCreds =
    (await readData("creds")) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data: { [_: string]: SignalDataTypeMap[typeof type] } = {};
          await Promise.all(
            ids.map(async id => {
              let value = await readData(`${type}-${id}`);
              if (type === "app-state-sync-key" && value) {
                value = proto.Message.AppStateSyncKeyData.fromObject(value);
              }

              data[id] = value;
            })
          );

          return data;
        },
        set: async data => {
          const tasks: Promise<void>[] = [];
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              const file = `${category}-${id}`;
              tasks.push(value ? writeData(value, file) : removeData(file));
            }
          }

          await Promise.all(tasks);
        }
      }
    },
    saveCreds: () => {
      return writeData(creds, "creds");
    }
  };
};
