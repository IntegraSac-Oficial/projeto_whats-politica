import pino from "pino";
import moment from "moment-timezone";

const timezoned = () => {
  return moment().tz("America/Sao_Paulo").format("DD-MM-YYYY HH:mm:ss");
};

const allowedLevels = ["debug", "info", "warn", "error"] as const;
const envLevel = (process.env.LOG_LEVEL || "info").toLowerCase();
const level: (typeof allowedLevels)[number] = (
  allowedLevels as readonly string[]
).includes(envLevel)
  ? (envLevel as any)
  : "info";

const logger = pino({
  level,
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
      levelFirst: true,
      translateTime: "SYS:dd-mm-yyyy HH:MM:ss",
      ignore: "pid,hostname"
    }
  },
  timestamp: () => `,"time":"${timezoned()}"`
});

export default logger;
