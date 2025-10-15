import CheckContactNumber from "./CheckNumber";

type ValidateResult = {
  status: "ok" | "invalid" | "skipped";
  normalized: string | null;
};

const digitsOnly = (v: string) => (v || "").replace(/\D/g, "");

export const ValidateSignupWhatsAppNumber = async (
  rawPhone: string
): Promise<ValidateResult> => {
  const digits = digitsOnly(rawPhone);
  if (!digits) return { status: "invalid", normalized: null };

  try {
    const jidBase = await CheckContactNumber(digits, 1, false);
    if (!jidBase) return { status: "invalid", normalized: null };

    const normalized = jidBase.startsWith("55") ? jidBase.slice(2) : jidBase;
    if (normalized.length === 10 || normalized.length === 11) {
      return { status: "ok", normalized };
    }
    return { status: "invalid", normalized: null };
  } catch (err: any) {
    const msg = String(err?.message || err);
    if (msg.includes("ERR_NO_DEF_WAPP_FOUND")) {
      return { status: "skipped", normalized: null };
    }
    return { status: "invalid", normalized: null };
  }
};

export default ValidateSignupWhatsAppNumber;
