import { WASocket } from "baileys";
import { getGroupMetadataCached } from "./getGroupMetadataCached";

export async function buildMentionedJid(
  wbot: WASocket & { id?: number; store?: any },
  groupJid: string,
  text?: string
): Promise<string[] | undefined> {
  if (!text) return undefined;
  const matches = Array.from(text.matchAll(/@([0-9]{6,20})/g));
  if (matches.length === 0) return undefined;

  const meta = await getGroupMetadataCached(wbot as any, groupJid, {
    ensureParticipants: true
  });

  const numbers = new Set(matches.map(m => m[1]));
  const jidSet = new Set<string>();
  const participants = meta.participants || [];

  for (const p of participants as any[]) {
    const num = String(p?.id || "").split("@")[0];
    if (numbers.has(num)) {
      jidSet.add(String(p.id));
    }
  }

  return jidSet.size ? Array.from(jidSet) : undefined;
}
