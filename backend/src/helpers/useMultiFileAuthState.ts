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

export const useMultiFileAuthState = async (
  whatsapp: Whatsapp
): Promise<{ state: AuthenticationState; saveCreds: () => Promise<void> }> => {
  console.log(`[useMultiFileAuthState] Inicializando para whatsapp ID: ${whatsapp.id}, Nome: ${whatsapp.name}`);
  const baseDir = process.env.SESSIONS_DIR; // Só salva local se definir
  const sessionDir = baseDir ? path.join(baseDir, String(whatsapp.id)) : "";
  console.log(`[useMultiFileAuthState] baseDir: ${baseDir}, sessionDir: ${sessionDir}`);

  const ensureDir = async () => {
    if (!baseDir) return;
    try {
      await fs.mkdir(sessionDir, { recursive: true });
    } catch {}
  };

  const writeData = async (data: any, file: string) => {
    console.log(`[writeData] ID ${whatsapp.id}: Salvando arquivo "${file}"...`);
    const jsonData = JSON.stringify(data, BufferJSON.replacer);
    
    try {
      // Salvar Redis PRIMEIRO (prioridade)
      console.log(`[writeData] ID ${whatsapp.id}: Salvando "${file}" no Redis (${jsonData.length} bytes)...`);
      await cacheLayer.set(`sessions:${whatsapp.id}:${file}`, jsonData);
      console.log(`[writeData] ID ${whatsapp.id}: ✅ "${file}" salvo no Redis`);
      
      // Salvar em disco em background (não aguarda)
      if (baseDir) {
        (async () => {
          try {
            await ensureDir();
            const filePath = path.join(sessionDir, `${file}.json`);
            await fs.writeFile(filePath, jsonData);
            console.log(`[writeData] ID ${whatsapp.id}: ✅ "${file}" salvo em disco`);
          } catch (err) {
            console.error(`[writeData] ID ${whatsapp.id}: ❌ Erro ao salvar arquivo ${file}:`, err.message);
          }
        })();
      }
    } catch (error) {
      console.error(`[writeData] ID ${whatsapp.id}: ❌ Erro crítico ao salvar ${file} no Redis:`, error);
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
      console.log(`[saveCreds] ID ${whatsapp.id}: Função saveCreds chamada!`);
      return writeData(creds, "creds");
    }
  };
};
