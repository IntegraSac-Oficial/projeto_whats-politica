import * as Sentry from "@sentry/node";
import { QueryTypes } from "sequelize";

import logger from "../utils/logger";
import sequelize from "../database";
import User from "../models/User";
const CronJob = require("cron").CronJob;

async function handleLoginStatus(job) {
  const users: { id: number }[] = await sequelize.query(
    `select id from "Users" where "updatedAt" < now() - '5 minutes'::interval and online = true`,
    { type: QueryTypes.SELECT }
  );
  for (let item of users) {
    try {
      const user = await User.findByPk(item.id);
      await user.update({ online: false });
      logger.info(`Usuario passado para offline: ${item.id}`);
    } catch (e: any) {
      Sentry.captureException(e);
    }
  }
}

export async function initUserMonitorQueues() {
  new CronJob("* * * * *", () => handleLoginStatus({} as any)).start();
  logger.info("Monitoramento de status de usuário inicializado (cron)");
}
