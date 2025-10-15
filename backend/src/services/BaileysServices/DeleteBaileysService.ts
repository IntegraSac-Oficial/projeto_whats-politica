import Baileys from "../../models/Baileys";
import path from "path";
import { promises as fs } from "fs";

const DeleteBaileysService = async (id: string | number): Promise<void> => {
  const baileysData = await Baileys.findOne({
    where: {
      whatsappId: id
    }
  });

  if (baileysData) {
    await baileysData.destroy();
  }

  try {
    const baseDir = process.env.SESSIONS_DIR;
    if (baseDir) {
      const sessionDir = path.join(baseDir, String(id));
      await fs.rm(sessionDir, { recursive: true, force: true });
    }
  } catch {}
};

export default DeleteBaileysService;
