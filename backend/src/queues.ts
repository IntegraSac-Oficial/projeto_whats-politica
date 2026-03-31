import * as Sentry from "@sentry/node";
import { SendMessage } from "./helpers/SendMessage";
import Whatsapp from "./models/Whatsapp";
import logger from "./utils/logger";
import moment from "moment";
import Schedule from "./models/Schedule";
import { Op, QueryTypes } from "sequelize";
import GetDefaultWhatsApp from "./helpers/GetDefaultWhatsApp";
import Campaign from "./models/Campaign";
import Queues from "./models/Queue";
import ContactList from "./models/ContactList";
import ContactListItem from "./models/ContactListItem";
import { isEmpty, isNil, isArray } from "lodash";
import CampaignSetting from "./models/CampaignSetting";
import CampaignShipping from "./models/CampaignShipping";
import sequelize from "./database";
import { getIO } from "./libs/socket";
import path from "path";
import User from "./models/User";
import Company from "./models/Company";
import Contact from "./models/Contact";
import Queue from "./models/Queue";
import { ClosedAllOpenTickets } from "./services/WbotServices/wbotClosedTickets";
import Ticket from "./models/Ticket";
import ShowContactService from "./services/ContactServices/ShowContactService";
import UserQueue from "./models/UserQueue";
import ShowTicketService from "./services/TicketServices/ShowTicketService";
import SendWhatsAppMessage from "./services/WbotServices/SendWhatsAppMessage";
import UpdateTicketService from "./services/TicketServices/UpdateTicketService";
import { addSeconds, differenceInSeconds } from "date-fns";
const CronJob = require("cron").CronJob;
import CompaniesSettings from "./models/CompaniesSettings";
import {
  verifyMediaMessage,
  verifyMessage
} from "./services/WbotServices/wbotMessageListener";
import CreateLogTicketService from "./services/TicketServices/CreateLogTicketService";
import formatBody from "./helpers/Mustache";
import TicketTag from "./models/TicketTag";
import Tag from "./models/Tag";
import Plan from "./models/Plan";
import { publishMessage } from "./rabbitmq";
import { publishDelayedCampaign } from "./rabbitmq/producers/delayedProducer";
import fs from "fs";
import { publishDelayedSchedule } from "./rabbitmq/producers/delayedScheduleProducer";
import { publishDelayedCampaignStart } from "./rabbitmq/producers/delayedCampaignStartProducer";
import { literal } from "sequelize";
import { sendWebhook } from "./services/CampaignService/WebhookService";
import { SendMail } from "./helpers/SendMail";

interface CampaignSettings {
  messageInterval: number;
  longerIntervalAfter: number;
  greaterInterval: number;
  variables: any[];
}

interface PrepareContactData {
  contactId: number;
  campaignId: number;
  delay: number;
  variables: any[];
}

interface DispatchCampaignData {
  campaignId: number;
  campaignShippingId: number;
  contactListItemId: number;
}

import { CampaignLock } from "./libs/campaignLock";
import { CampaignRateLimitService } from "./services/CampaignService/RateLimitService";
import { CampaignBlacklistService } from "./services/CampaignService/BlacklistService";

async function handleConfirmationTimeouts() {
  try {
    const campaigns = await Campaign.findAll({
      where: {
        confirmation: true,
        confirmationTimeoutHours: { [Op.not]: null }
      },
      attributes: ["id", "companyId", "confirmationTimeoutHours"]
    });

    for (const camp of campaigns) {
      const timeoutMinutes = camp.get("confirmationTimeoutHours") as any;
      if (!timeoutMinutes || Number(timeoutMinutes) <= 0) continue;

      const [affected] = await CampaignShipping.update(
        { notConfirmedAt: moment().toDate() },
        {
          where: {
            campaignId: camp.id,
            confirmation: { [Op.is]: null },
            confirmationRequestedAt: { [Op.ne]: null },
            notConfirmedAt: { [Op.is]: null },
            deliveredAt: { [Op.is]: null },
            [Op.and]: [
              literal(
                `"confirmationRequestedAt" + (interval '${Number(
                  timeoutMinutes
                )} minute') < NOW()`
              )
            ]
          }
        }
      );

      if (affected > 0) {
        const io = getIO();
        io.of(String(camp.companyId)).emit(
          `company-${camp.companyId}-campaign`,
          {
            action: "timeoutMarked",
            campaignId: camp.id,
            affected
          }
        );
      }
    }
  } catch (err: any) {
    Sentry.captureException(err);
    logger.error(`Erro em handleConfirmationTimeouts: ${err.message}`);
  }
}

async function handleVerifySchedules() {
  try {
    const { count, rows: schedules } = await Schedule.findAndCountAll({
      where: {
        status: "PENDENTE",
        sentAt: null,
        sendAt: {
          [Op.gte]: moment().format("YYYY-MM-DD HH:mm:ss"),
          [Op.lte]: moment().add("30", "seconds").format("YYYY-MM-DD HH:mm:ss")
        }
      },
      include: [
        { model: Contact, as: "contact" },
        { model: User, as: "user", attributes: ["name"] }
      ],
      distinct: true,
      subQuery: false
    });

    if (count > 0) {
      await Promise.all(
        schedules.map(async schedule => {
          await schedule.update({ status: "AGENDADA" });
          await publishDelayedSchedule(
            {
              type: "schedule",
              whatsappId: 0 as any,
              companyId: schedule.companyId,
              scheduleId: schedule.id,
              body: "",
              timestamp: new Date()
            } as any,
            40000
          );
          logger.info(`Disparo agendado para: ${schedule.contact.name}`);
        })
      );
    }
  } catch (e: any) {
    Sentry.captureException(e);
    logger.error("SendScheduledMessage -> Verify: erro", {
      message: e.message,
      stack: e.stack
    });
    // Não re-lançar para evitar unhandledRejection que mata o processo
  }
}

export async function handleSendScheduledMessage(jobLike: {
  data: { schedule: any };
}) {
  const {
    data: { schedule }
  } = jobLike;
  let scheduleRecord: Schedule | null = null;

  try {
    scheduleRecord = await Schedule.findByPk(schedule.id);
  } catch (e) {
    Sentry.captureException(e);
    logger.info(`Erro ao tentar consultar agendamento: ${schedule.id}`);
  }

  try {
    let whatsapp;

    if (!isNil(schedule.whatsappId)) {
      whatsapp = await Whatsapp.findByPk(schedule.whatsappId);
    }

    if (!whatsapp) whatsapp = await GetDefaultWhatsApp(schedule.companyId);

    let filePath: string | null = null;
    if (schedule.mediaPath) {
      const baseDir = path.resolve("public", `company${schedule.companyId}`);
      const sanitizedSegments = path
        .normalize(schedule.mediaPath)
        .split(/[\\/]+/)
        .filter(Boolean)
        .filter(segment => segment !== "..");

      while (sanitizedSegments.length) {
        const firstSegment = sanitizedSegments[0];
        const lowerSegment = firstSegment.toLowerCase();
        const isDriveLetter = /^[a-z]:$/i.test(firstSegment);

        if (
          lowerSegment === "public" ||
          lowerSegment === `company${schedule.companyId}`.toLowerCase() ||
          isDriveLetter
        ) {
          sanitizedSegments.shift();
        } else {
          break;
        }
      }

      const relativePath = sanitizedSegments.join(path.sep);

      if (relativePath) {
        const isAlreadyInSchedules =
          sanitizedSegments[0]?.toLowerCase() === "schedules";

        const candidatePaths = [path.resolve(baseDir, relativePath)];

        if (!isAlreadyInSchedules) {
          candidatePaths.push(path.resolve(baseDir, "schedules", relativePath));
        }

        const existingCandidate = candidatePaths.find(candidate =>
          fs.existsSync(candidate)
        );

        filePath = existingCandidate || candidatePaths[0];
      } else {
        logger.warn(
          `Agendamento ${schedule.id} possui mediaPath inválido: ${schedule.mediaPath}`
        );
      }
    }

    // Sempre criar/usar ticket para rastreabilidade
    {
      let ticket = await Ticket.findOne({
        where: {
          contactId: schedule.contact.id,
          companyId: schedule.companyId,
          whatsappId: whatsapp.id,
          status: ["open", "pending"]
        }
      });

      if (!ticket)
        ticket = await Ticket.create({
          companyId: schedule.companyId,
          contactId: schedule.contactId,
          whatsappId: whatsapp.id,
          queueId: schedule.queueId,
          userId: schedule.ticketUserId,
          status: schedule.statusTicket === "open" && !schedule.ticketUserId
            ? "pending"
            : (schedule.statusTicket || "closed")
        });

      ticket = await ShowTicketService(ticket.id, schedule.companyId);

      let bodyMessage;

      if (schedule.assinar && !isNil(schedule.userId)) {
        bodyMessage = `*${schedule?.user?.name}:*\n${schedule.body.trim()}`;
      } else {
        bodyMessage = schedule.body.trim();
      }
      const sentMessage = await SendMessage(
        whatsapp,
        {
          number: schedule.contact.number,
          body: `\u200e${formatBody(bodyMessage, ticket)}`,
          mediaPath: filePath,
          companyId: schedule.companyId,
          ticket,
          skipQueue: true
        },
        schedule.contact.isGroup
      );

      if (schedule.mediaPath) {
        await verifyMediaMessage(
          sentMessage,
          ticket,
          ticket.contact,
          null,
          true,
          false,
          whatsapp
        );
      } else {
        await verifyMessage(
          sentMessage,
          ticket,
          ticket.contact,
          null,
          true,
          false
        );
      }
    }

    const intervalValue = Number(schedule.valorIntervalo) || 0;
    const allowedRepetitions = Number(schedule.enviarQuantasVezes) || 0;
    const currentRepetition = Number(schedule.contadorEnvio) || 0;

    const shouldReschedule =
      intervalValue > 0 && currentRepetition < allowedRepetitions;

    if (shouldReschedule) {
      const referenceMoment = moment(schedule.sendAt);
      const baseMoment = referenceMoment.isValid() ? referenceMoment : moment();

      const nextExecution = baseMoment.clone();
      const intervalType = Number(schedule.intervalo) || 1;

      switch (intervalType) {
        case 1:
          nextExecution.add(intervalValue, "days");
          break;
        case 2:
          nextExecution.add(intervalValue, "weeks");
          break;
        case 3:
          nextExecution.add(intervalValue, "months");
          break;
        case 4:
          nextExecution.add(intervalValue, "minutes");
          break;
        default:
          throw new Error("Intervalo inválido");
      }

      const isBusinessDay = (date: moment.Moment) => {
        const isoWeekday = date.isoWeekday();
        return isoWeekday >= 1 && isoWeekday <= 5;
      };

      const dayType = Number(schedule.tipoDias) || 4;
      if (dayType === 5) {
        while (!isBusinessDay(nextExecution)) {
          nextExecution.subtract(1, "day");
        }
      } else if (dayType === 6) {
        while (!isBusinessDay(nextExecution)) {
          nextExecution.add(1, "day");
        }
      }

      await scheduleRecord?.update({
        status: "PENDENTE",
        contadorEnvio: currentRepetition + 1,
        sendAt: nextExecution.toDate()
      });
    } else {
      await scheduleRecord?.update({
        sentAt: new Date(moment().format("YYYY-MM-DD HH:mm")),
        status: "ENVIADA"
      });
    }
    logger.info(`Mensagem agendada enviada para: ${schedule.contact.name}`);
  } catch (e: any) {
    Sentry.captureException(e);
    await scheduleRecord?.update({
      status: "ERRO"
    });
    logger.error("SendScheduledMessage -> SendMessage: error", e.message);
    throw e;
  }
}

async function handleVerifyCampaigns() {
  // Usar lock distribuído ao invés de flag global
  const lockAcquired = await CampaignLock.acquire();
  if (!lockAcquired) {
    return; // Outra instância já está processando
  }

  try {
    await new Promise(r => setTimeout(r, 1500));

    const campaigns: { id: number; scheduledAt: string }[] =
      await sequelize.query(
        `SELECT id, "scheduledAt" FROM "Campaigns" c
        WHERE "scheduledAt" BETWEEN NOW() AND NOW() + INTERVAL '3 hour' AND status = 'PROGRAMADA'`,
        { type: QueryTypes.SELECT }
      );

    if (campaigns.length > 0) {
      logger.info(`🔍 Campanhas encontradas: ${campaigns.length}`);

      const promises = campaigns.map(async campaign => {
        try {
          await sequelize.query(
            `UPDATE "Campaigns" SET status = 'EM_ANDAMENTO' WHERE id = ${campaign.id}`
          );

          // Buscar campanha atualizada e enviar webhook
          const updatedCampaign = await Campaign.findByPk(campaign.id);
          if (updatedCampaign) {
            await sendWebhook(updatedCampaign.companyId, "campaign.started", updatedCampaign);
          }

          await publishDelayedCampaignStart(
            {
              type: "campaign.start",
              whatsappId: 0 as any,
              companyId: 0 as any,
              campaignId: campaign.id,
              body: "",
              timestamp: new Date()
            } as any,
            1000
          );
        } catch (err) {
          Sentry.captureException(err);
        }
      });

      await Promise.all(promises);

      logger.info(
        "✅ Todas as campanhas foram adicionadas para processamento."
      );
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`❌ Error processing campaigns: ${err.message}`);
  } finally {
    await CampaignLock.release();
  }
}

async function getCampaign(id) {
  try {
    // First fetch the campaign to check its channel
    const campaignBasic = await Campaign.findByPk(id, {
      attributes: ["id", "channel"]
    });

    const isEmailCampaign = campaignBasic?.channel === "email";

    const contactWhere: any = isEmailCampaign
      ? { email: { [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: "" }] } }
      : { isWhatsappValid: true };

    return await Campaign.findOne({
      where: { id },
      include: [
        {
          model: ContactList,
          as: "contactList",
          attributes: ["id", "name"],
          include: [
            {
              model: ContactListItem,
              as: "contacts",
              attributes: [
                "id",
                "name",
                "number",
                "email",
                "isWhatsappValid",
                "isGroup"
              ],
              where: contactWhere
            }
          ]
        },
        {
          model: Whatsapp,
          as: "whatsapp",
          attributes: ["id", "name"]
        }
      ]
    });
  } catch (error) {
    logger.error(`Erro ao buscar detalhes da campanha ${id}: ${error.message}`);
    return null;
  }
}

async function getContact(id) {
  return await ContactListItem.findByPk(id, {
    attributes: ["id", "name", "number", "email", "isGroup"]
  });
}

async function getSettings(campaign): Promise<CampaignSettings> {
  try {
    const settings = await CampaignSetting.findAll({
      where: { companyId: campaign.companyId },
      attributes: ["key", "value"]
    });

    let messageInterval: number = 20;
    let longerIntervalAfter: number = 20;
    let greaterInterval: number = 60;
    let variables: any[] = [];

    settings.forEach(setting => {
      if (setting.key === "messageInterval") {
        messageInterval = JSON.parse(setting.value);
      }
      if (setting.key === "longerIntervalAfter") {
        longerIntervalAfter = JSON.parse(setting.value);
      }
      if (setting.key === "greaterInterval") {
        greaterInterval = JSON.parse(setting.value);
      }
      if (setting.key === "variables") {
        variables = JSON.parse(setting.value);
      }
    });

    return {
      messageInterval,
      longerIntervalAfter,
      greaterInterval,
      variables
    };
  } catch (error) {
    logger.error(error);
    throw error;
  }
}

export function parseToMilliseconds(seconds) {
  return seconds * 1000;
}

function getCampaignValidMessages(campaign) {
  const messages = [];

  if (!isEmpty(campaign.message1) && !isNil(campaign.message1)) {
    messages.push(campaign.message1);
  }

  if (!isEmpty(campaign.message2) && !isNil(campaign.message2)) {
    messages.push(campaign.message2);
  }

  if (!isEmpty(campaign.message3) && !isNil(campaign.message3)) {
    messages.push(campaign.message3);
  }

  if (!isEmpty(campaign.message4) && !isNil(campaign.message4)) {
    messages.push(campaign.message4);
  }

  if (!isEmpty(campaign.message5) && !isNil(campaign.message5)) {
    messages.push(campaign.message5);
  }

  return messages;
}

function getCampaignValidConfirmationMessages(campaign) {
  const messages = [];

  if (
    !isEmpty(campaign.confirmationMessage1) &&
    !isNil(campaign.confirmationMessage1)
  ) {
    messages.push(campaign.confirmationMessage1);
  }

  if (
    !isEmpty(campaign.confirmationMessage2) &&
    !isNil(campaign.confirmationMessage2)
  ) {
    messages.push(campaign.confirmationMessage2);
  }

  if (
    !isEmpty(campaign.confirmationMessage3) &&
    !isNil(campaign.confirmationMessage3)
  ) {
    messages.push(campaign.confirmationMessage3);
  }

  if (
    !isEmpty(campaign.confirmationMessage4) &&
    !isNil(campaign.confirmationMessage4)
  ) {
    messages.push(campaign.confirmationMessage4);
  }

  if (
    !isEmpty(campaign.confirmationMessage5) &&
    !isNil(campaign.confirmationMessage5)
  ) {
    messages.push(campaign.confirmationMessage5);
  }

  return messages;
}

function getProcessedMessage(msg: string, variables: any[], contact: any) {
  let finalMessage = msg;

  if (finalMessage.includes("{nome}")) {
    finalMessage = finalMessage.replace(/{nome}/g, contact.name);
  }

  if (finalMessage.includes("{email}")) {
    finalMessage = finalMessage.replace(/{email}/g, contact.email);
  }

  if (finalMessage.includes("{numero}")) {
    finalMessage = finalMessage.replace(/{numero}/g, contact.number);
  }

  if (variables[0]?.value !== "[]") {
    variables.forEach(variable => {
      if (finalMessage.includes(`{${variable.key}}`)) {
        const regex = new RegExp(`{${variable.key}}`, "g");
        finalMessage = finalMessage.replace(regex, variable.value);
      }
    });
  }

  return finalMessage;
}

export function randomValue(min, max) {
  return Math.floor(Math.random() * max) + min;
}

async function verifyAndFinalizeCampaign(campaign) {
  const { companyId, contacts } = campaign.contactList;

  const count1 = contacts.length;

  const delivered = await CampaignShipping.count({
    where: {
      campaignId: campaign.id,
      deliveredAt: { [Op.ne]: null }
    }
  });
  const failed = await CampaignShipping.count({
    where: {
      campaignId: campaign.id,
      error: true
    }
  });
  const notConfirmed = await CampaignShipping.count({
    where: {
      campaignId: campaign.id,
      notConfirmedAt: { [Op.ne]: null }
    }
  });
  const count2 = delivered + failed + notConfirmed;

  if (count1 === count2) {
    await campaign.update({ status: "FINALIZADA", completedAt: moment() });
    await campaign.reload();

    // Enviar webhook de finalização
    await sendWebhook(campaign.companyId, "campaign.completed", campaign, {
      totalContacts: count1,
      delivered,
      failed,
      notConfirmed
    });
  }

  const io = getIO();
  io.of(companyId).emit(`company-${campaign.companyId}-campaign`, {
    action: "update",
    record: campaign
  });
}

export async function handleProcessCampaign(jobLike: { data: { id: number } }) {
  try {
    const { id } = jobLike.data;
    const BATCH_SIZE = 500; // Processar em lotes de 500 contatos
    
    // Buscar campanha sem carregar todos os contatos de uma vez
    const campaign = await Campaign.findByPk(id, {
      include: [
        {
          model: ContactList,
          as: "contactList",
          attributes: ["id", "name"]
        },
        {
          model: Whatsapp,
          as: "whatsapp",
          attributes: ["id", "name"]
        }
      ]
    });

    if (!campaign || !campaign.contactListId) {
      logger.error(`❌ Campanha ${id} não encontrada ou sem lista de contatos`);
      return;
    }

    const settings = await getSettings(campaign);
    
    const isEmailCampaign = campaign.channel === "email";

    // Definir filtro de contatos baseado no canal
    const contactWhereClause: any = isEmailCampaign
      ? {
          contactListId: campaign.contactListId,
          email: { [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: "" }] }
        }
      : {
          contactListId: campaign.contactListId,
          isWhatsappValid: true
        };

    // Contar total de contatos válidos
    const totalContacts = await ContactListItem.count({
      where: contactWhereClause
    });

    if (totalContacts === 0) {
      logger.warn(`⚠️ Campanha ${id} não possui contatos válidos`);
      return;
    }

    logger.info(
      `📢 Campanha ${campaign.id} sendo agendada para ${totalContacts} contatos (processamento em batches de ${BATCH_SIZE})`
    );

    const longerIntervalAfter = parseToMilliseconds(
      settings.longerIntervalAfter
    );
    const greaterInterval = parseToMilliseconds(settings.greaterInterval);
    const messageInterval = settings.messageInterval;

    let baseDelay = campaign.scheduledAt || new Date();
    let currentBatch = campaign.currentBatch || 0;
    let processedCount = 0;

    // Processar em batches
    while (processedCount < totalContacts) {
      const contacts = await ContactListItem.findAll({
        where: contactWhereClause,
        attributes: ["id", "name", "number", "email", "isGroup"],
        limit: BATCH_SIZE,
        offset: currentBatch * BATCH_SIZE
      });

      if (contacts.length === 0) {
        break; // Não há mais contatos
      }

      for (let i = 0; i < contacts.length; i++) {
        // Verificar se contato está na blacklist
        const isBlacklisted = await CampaignBlacklistService.isBlacklisted(
          contacts[i].number,
          campaign.companyId
        );

        if (isBlacklisted) {
          logger.info(
            `⏭️ Contato ${contacts[i].number} está na blacklist. Pulando envio.`
          );
          continue; // Pular este contato
        }

        const globalIndex = currentBatch * BATCH_SIZE + i;
        baseDelay = addSeconds(
          baseDelay,
          globalIndex > longerIntervalAfter ? greaterInterval : messageInterval
        );

        const delay = calculateDelay(
          globalIndex,
          baseDelay,
          longerIntervalAfter,
          greaterInterval,
          messageInterval
        );

        await handlePrepareContact({
          data: {
            contactId: contacts[i].id,
            campaignId: campaign.id,
            variables: settings.variables,
            delay
          }
        });
      }

      processedCount += contacts.length;
      currentBatch++;

      // Atualizar progresso no banco
      await campaign.update({ currentBatch });

      logger.info(
        `📊 Campanha ${campaign.id}: Processados ${processedCount}/${totalContacts} contatos (batch ${currentBatch})`
      );
    }

    // Resetar currentBatch quando concluir
    await campaign.update({ currentBatch: 0 });
    logger.info(`✅ Campanha ${campaign.id} concluída: ${processedCount} contatos agendados`);
  } catch (err: any) {
    Sentry.captureException(err);
    logger.error(`❌ Erro ao processar campanha: ${err.message}`);
  }
}

function calculateDelay(
  index,
  baseDelay,
  longerIntervalAfter,
  greaterInterval,
  messageInterval
) {
  const diffSeconds = differenceInSeconds(baseDelay, new Date());
  if (index > longerIntervalAfter) {
    return diffSeconds * 1000 + greaterInterval;
  } else {
    return diffSeconds * 1000 + messageInterval;
  }
}

async function handlePrepareContact(jobLike: { data: PrepareContactData }) {
  try {
    const { contactId, campaignId, delay, variables }: PrepareContactData =
      jobLike.data;

    const campaign = await getCampaign(campaignId);
    if (!campaign) {
      logger.error(`❌ Campaign ID ${campaignId} não encontrada`);
      return;
    }

    const contact = await getContact(contactId);
    if (!contact) {
      logger.error(
        `❌ Contact ID ${contactId} não encontrado para a campanha ${campaignId}`
      );
      return;
    }

    const campaignShipping: any = {};
    campaignShipping.number = contact.number;
    campaignShipping.contactId = contactId;
    campaignShipping.campaignId = campaignId;
    const messages = getCampaignValidMessages(campaign);

    if (messages.length >= 0) {
      const radomIndex = randomValue(0, messages.length);
      const message = getProcessedMessage(
        messages[radomIndex] || "",
        variables,
        contact
      );
      campaignShipping.message = message === null ? "" : `\u200c${message}`;
    }

    if (campaign.confirmation) {
      const confirmationMessages =
        getCampaignValidConfirmationMessages(campaign);
      if (confirmationMessages.length) {
        const radomIndex = randomValue(0, confirmationMessages.length);
        const message = getProcessedMessage(
          confirmationMessages[radomIndex] || "",
          variables,
          contact
        );
        campaignShipping.confirmationMessage = `\u200c${message}`;
      }
    }

    const [record, created] = await CampaignShipping.findOrCreate({
      where: {
        campaignId: campaignShipping.campaignId,
        contactId: campaignShipping.contactId
      },
      defaults: campaignShipping
    });

    if (
      !created &&
      record.deliveredAt === null &&
      record.confirmationRequestedAt === null
    ) {
      record.set(campaignShipping);
      await record.save();
    }

    if (record.jobId) {
      logger.info(
        `⏭️  Já existe jobId para CampaignShipping ${record.id} (campanha ${campaign.id}). Pulando reagendamento.`
      );
      await verifyAndFinalizeCampaign(campaign);
      return;
    }

    // Email campaign: send directly via SendMail instead of RabbitMQ
    if (campaign.channel === "email") {
      if (
        record.deliveredAt === null &&
        record.confirmationRequestedAt === null
      ) {
        try {
          // Fetch smtpRateLimitDelay from CompaniesSettings
          const companySettings = await CompaniesSettings.findOne({
            where: { companyId: campaign.companyId }
          });
          const smtpRateLimitDelay = parseInt(
            companySettings?.smtpRateLimitDelay || "1000",
            10
          );

          // Apply rate limit delay before sending
          if (smtpRateLimitDelay > 0) {
            await new Promise(resolve =>
              setTimeout(resolve, smtpRateLimitDelay)
            );
          }

          const emailBody = campaignShipping.message || "";
          const emailSubject = campaign.emailSubject || campaign.name || "Campanha";

          await SendMail({
            companyId: campaign.companyId,
            to: contact.email,
            subject: emailSubject,
            html: emailBody
          });

          await record.update({
            deliveredAt: moment().toDate(),
            jobId: String(`email-${campaign.id}-${record.id}`)
          });

          logger.info(
            `📧 Email enviado para ${contact.email} (campanha ${campaign.id}, shipping ${record.id})`
          );
        } catch (emailErr: any) {
          await record.update({
            error: true,
            errorMessage: emailErr.message || "Erro ao enviar email",
            jobId: String(`email-err-${campaign.id}-${record.id}`)
          });

          logger.error(
            `❌ Erro ao enviar email para ${contact.email} (campanha ${campaign.id}): ${emailErr.message}`
          );
        }
      }

      await verifyAndFinalizeCampaign(campaign);
      return;
    }

    // WhatsApp campaign: publish to RabbitMQ as before
    if (
      record.deliveredAt === null &&
      record.confirmationRequestedAt === null
    ) {
      if (campaign.confirmation) {
        await publishDelayedCampaign(
          {
            type: "campaign",
            whatsappId: campaign.whatsappId,
            companyId: campaign.companyId,
            campaignId: campaign.id,
            contactId: contactId,
            body: campaignShipping.confirmationMessage || "",
            timestamp: new Date(),
            campaignShippingId: record.id,
            isGroup: !!(await ContactListItem.findByPk(contactId))?.isGroup,
            stage: "confirmation"
          } as any,
          Math.max(0, delay)
        );

        await record.update({
          jobId: String(`rbmq-confirm-${campaign.id}-${record.id}`)
        });
      } else {
        await publishDelayedCampaign(
          {
            type: "campaign",
            whatsappId: campaign.whatsappId,
            companyId: campaign.companyId,
            campaignId: campaign.id,
            contactId: contactId,
            body: campaignShipping.message,
            timestamp: new Date(),
            mediaUrl: campaign.mediaPath
              ? validateMediaPath(campaign.companyId, campaign.mediaPath)
              : undefined,
            campaignShippingId: record.id,
            isGroup: !!(await ContactListItem.findByPk(contactId))?.isGroup
          } as any,
          Math.max(0, delay)
        );

        await record.update({
          jobId: String(`rbmq-${campaign.id}-${record.id}`)
        });
      }
    }

    await verifyAndFinalizeCampaign(campaign);
  } catch (err: any) {
    Sentry.captureException(err);
    logger.error(`❌ campaignQueue -> PrepareContact -> error: ${err.message}`);
  }
}

async function handleDispatchCampaign(jobLike: { data: DispatchCampaignData }) {
  try {
    const { data } = jobLike;
    const { campaignShippingId, campaignId }: DispatchCampaignData = data;

    const campaign = await Campaign.findByPk(campaignId, {
      include: [
        {
          model: ContactList,
          as: "contactList",
          attributes: ["id", "name"],
          include: [
            {
              model: ContactListItem,
              as: "contacts",
              attributes: [
                "id",
                "name",
                "number",
                "email",
                "isWhatsappValid",
                "isGroup"
              ]
            }
          ]
        },
        {
          model: Whatsapp,
          as: "whatsapp",
          attributes: ["id", "name"]
        }
      ]
    });

    if (!campaign || !campaign.whatsapp) {
      logger.error(
        `❌ campaignQueue -> DispatchCampaign -> error: campanha ou whatsapp não encontrado`
      );
      return;
    }

    const campaignShipping = await CampaignShipping.findByPk(
      campaignShippingId,
      {
        include: [{ model: ContactListItem, as: "contact" }]
      }
    );

    if (!campaignShipping || !campaignShipping.contact) {
      logger.error(
        `❌ campaignQueue -> DispatchCampaign -> error: contato não encontrado`
      );
      return;
    }

    const contactListItem = campaign.contactList?.contacts?.find(
      c => c.id === campaignShipping.contactId
    );

    if (!contactListItem) {
      logger.error(
        `❌ campaignQueue -> DispatchCampaign -> error: contato ID ${campaignShipping.contactId} não pertence à lista da campanha ${campaignId}`
      );
      return;
    }

    if (contactListItem.isGroup) {
      logger.warn(
        `⚠️ Contato ${campaignShipping.contact.name} (ID: ${campaignShipping.contactId}) é um grupo.`
      );

      await campaignShipping.update({
        deliveredAt: moment(),
        confirmation: false
      });
      return;
    }

    let mediaUrl = undefined;
    if (campaign.mediaPath) {
      mediaUrl = validateMediaPath(campaign.companyId, campaign.mediaPath);

      if (!mediaUrl) {
        logger.warn(
          `⚠️ Mídia não encontrada para campanha ${campaignId}. Continuando apenas com texto.`
        );
      }
    }

    await publishMessage("campaign", {
      type: "campaign",
      whatsappId: campaign.whatsappId,
      companyId: campaign.companyId,
      campaignId: campaignId,
      contactId: campaignShipping.contactId,
      body: campaignShipping.message,
      timestamp: new Date(),
      mediaUrl: mediaUrl,
      campaignShippingId: campaignShippingId,
      isGroup: contactListItem.isGroup
    });

    const io = getIO();
    io.of(String(campaign.companyId)).emit(
      `company-${campaign.companyId}-campaign`,
      {
        action: "update",
        record: campaign
      }
    );
  } catch (err: any) {
    Sentry.captureException(err);
    logger.error(`❌ Erro no handleDispatchCampaign: ${err.message}`);
    logger.error(err.stack);
  }
}

async function handleLoginStatus() {
  const thresholdTime = new Date();
  thresholdTime.setMinutes(thresholdTime.getMinutes() - 5);

  await User.update(
    { online: false },
    {
      where: {
        updatedAt: { [Op.lt]: thresholdTime },
        online: true
      }
    }
  );
}

async function handleVerifyQueue() {
  try {
    const companies = await Company.findAll({
      attributes: ["id", "name"],
      where: {
        status: true
      },
      include: [
        {
          model: Whatsapp,
          attributes: ["id", "name", "status", "timeSendQueue", "sendIdQueue"]
        }
      ]
    });

    companies.map(async c => {
      c.whatsapps.map(async w => {
        if (w.status === "CONNECTED") {
          var companyId = c.id;

          const moveQueue = w.timeSendQueue ? w.timeSendQueue : 0;
          const moveQueueId = w.sendIdQueue;
          const moveQueueTime = moveQueue;
          const idQueue = moveQueueId;
          const timeQueue = moveQueueTime;

          if (moveQueue > 0) {
            if (
              !isNaN(idQueue) &&
              Number.isInteger(idQueue) &&
              !isNaN(timeQueue) &&
              Number.isInteger(timeQueue)
            ) {
              const tempoPassado = moment()
                .subtract(timeQueue, "minutes")
                .utc()
                .format();

              const { count, rows: tickets } = await Ticket.findAndCountAll({
                attributes: ["id"],
                where: {
                  status: "pending",
                  queueId: null,
                  companyId: companyId,
                  whatsappId: w.id,
                  updatedAt: {
                    [Op.lt]: tempoPassado
                  }
                },
                include: [
                  {
                    model: Contact,
                    as: "contact",
                    attributes: [
                      "id",
                      "name",
                      "number",
                      "email",
                      "profilePicUrl",
                      "acceptAudioMessage",
                      "active",
                      "disableBot",
                      "urlPicture",
                      "lgpdAcceptedAt",
                      "companyId"
                    ],
                    include: ["extraInfo", "tags"]
                  },
                  {
                    model: Queue,
                    as: "queue",
                    attributes: ["id", "name", "color"]
                  },
                  {
                    model: Whatsapp,
                    as: "whatsapp",
                    attributes: ["id", "name", "expiresTicket", "groupAsTicket"]
                  }
                ]
              });

              if (count > 0) {
                tickets.map(async ticket => {
                  const queue = await Queue.findByPk(idQueue);

                  if (queue) {
                    await ticket.update({
                      queueId: idQueue
                    });

                    await CreateLogTicketService({
                      userId: null,
                      queueId: idQueue,
                      ticketId: ticket.id,
                      type: "redirect"
                    });

                    await ticket.reload();

                    const io = getIO();
                    io.of(String(companyId)).emit(
                      `company-${companyId}-ticket`,
                      {
                        action: "update",
                        ticket,
                        ticketId: ticket.id
                      }
                    );

                    logger.info(
                      `Atendimento Perdido: ${ticket.id} - Empresa: ${companyId}`
                    );
                  } else {
                    logger.error(
                      `Fila com id ${idQueue} não encontrada para a empresa ${companyId}. Não foi possível atualizar o ticket ${ticket.id}`
                    );
                  }
                });
              }
            } else {
              logger.info(`Condição não respeitada - Empresa: ${companyId}`);
            }
          }
        }
      });
    });
  } catch (e: any) {
    Sentry.captureException(e);
    logger.error("SearchForQueue -> VerifyQueue: error", e.message);
    throw e;
  }
}

async function handleRandomUser() {
  const jobR = new CronJob("0 */2 * * * *", async () => {
    try {
      const companies = await Company.findAll({
        attributes: ["id", "name"],
        where: {
          status: true
        },
        include: [
          {
            model: Queues,
            attributes: ["id", "name", "ativarRoteador", "tempoRoteador"],
            where: {
              ativarRoteador: true,
              tempoRoteador: {
                [Op.ne]: 0
              }
            }
          }
        ]
      });

      if (companies) {
        companies.map(async c => {
          c.queues.map(async q => {
            const { count, rows: tickets } = await Ticket.findAndCountAll({
              where: {
                companyId: c.id,
                status: "pending",
                queueId: q.id
              }
            });

            const getRandomUserId = userIds => {
              const randomIndex = Math.floor(Math.random() * userIds.length);
              return userIds[randomIndex];
            };

            const findUserById = async (userId, companyId) => {
              try {
                const user = await User.findOne({
                  where: {
                    id: userId,
                    companyId
                  }
                });

                if (user && user?.profile === "user") {
                  if (user.online === true) {
                    return user.id;
                  } else {
                    return 0;
                  }
                } else {
                  return 0;
                }
              } catch (errorV) {
                Sentry.captureException(errorV);
                logger.error(
                  "SearchForUsersRandom -> VerifyUsersRandom: error",
                  errorV.message
                );
                throw errorV;
              }
            };

            if (count > 0) {
              for (const ticket of tickets) {
                const { queueId, userId } = ticket;
                const tempoRoteador = q.tempoRoteador;
                const userQueues = await UserQueue.findAll({
                  where: {
                    queueId: queueId
                  }
                });

                const contact = await ShowContactService(
                  ticket.contactId,
                  ticket.companyId
                );

                const userIds = userQueues.map(userQueue => userQueue.userId);

                const tempoPassadoB = moment()
                  .subtract(tempoRoteador, "minutes")
                  .utc()
                  .toDate();
                const updatedAtV = new Date(ticket.updatedAt);

                let settings = await CompaniesSettings.findOne({
                  where: {
                    companyId: ticket.companyId
                  }
                });
                const sendGreetingMessageOneQueues =
                  settings.sendGreetingMessageOneQueues === "enabled" || false;

                if (!userId) {
                  const randomUserId = getRandomUserId(userIds);

                  if (
                    randomUserId !== undefined &&
                    (await findUserById(randomUserId, ticket.companyId)) > 0
                  ) {
                    if (sendGreetingMessageOneQueues) {
                      const ticketToSend = await ShowTicketService(
                        ticket.id,
                        ticket.companyId
                      );

                      await SendWhatsAppMessage({
                        body: `\u200e*Assistente Virtual*:\nAguarde enquanto localizamos um atendente... Você será atendido em breve!`,
                        ticket: ticketToSend
                      });
                    }

                    await UpdateTicketService({
                      ticketData: { status: "pending", userId: randomUserId },
                      ticketId: ticket.id,
                      companyId: ticket.companyId
                    });

                    logger.info(
                      `Ticket ID ${ticket.id} atualizado para UserId ${randomUserId} - ${ticket.updatedAt}`
                    );
                  } else {
                  }
                } else if (userIds.includes(userId)) {
                  if (tempoPassadoB > updatedAtV) {
                    const availableUserIds = userIds.filter(
                      id => id !== userId
                    );

                    if (availableUserIds.length > 0) {
                      const randomUserId = getRandomUserId(availableUserIds);

                      if (
                        randomUserId !== undefined &&
                        (await findUserById(randomUserId, ticket.companyId)) > 0
                      ) {
                        if (sendGreetingMessageOneQueues) {
                          const ticketToSend = await ShowTicketService(
                            ticket.id,
                            ticket.companyId
                          );
                          await SendWhatsAppMessage({
                            body: "*Assistente Virtual*:\nAguarde enquanto localizamos um atendente... Você será atendido em breve!",
                            ticket: ticketToSend
                          });
                        }

                        await UpdateTicketService({
                          ticketData: {
                            status: "pending",
                            userId: randomUserId
                          },
                          ticketId: ticket.id,
                          companyId: ticket.companyId
                        });

                        logger.info(
                          `Ticket ID ${ticket.id} atualizado para UserId ${randomUserId} - ${ticket.updatedAt}`
                        );
                      } else {
                      }
                    }
                  }
                }
              }
            }
          });
        });
      }
    } catch (e) {
      Sentry.captureException(e);
      logger.error(
        "SearchForUsersRandom -> VerifyUsersRandom: error",
        e.message
      );
      throw e;
    }
  });

  jobR.start();
}

async function handleProcessLanes() {
  const job = new CronJob("*/1 * * * *", async () => {
    const companies = await Company.findAll({
      include: [
        {
          model: Plan,
          as: "plan",
          attributes: ["id", "name", "useKanban"],
          where: {
            useKanban: true
          }
        }
      ]
    });
    companies.map(async c => {
      try {
        const companyId = c.id;

        const ticketTags = await TicketTag.findAll({
          include: [
            {
              model: Ticket,
              as: "ticket",
              where: {
                status: "open",
                fromMe: true,
                companyId
              },
              attributes: ["id", "contactId", "updatedAt", "whatsappId"]
            },
            {
              model: Tag,
              as: "tag",
              attributes: [
                "id",
                "timeLane",
                "nextLaneId",
                "greetingMessageLane"
              ],
              where: {
                companyId
              }
            }
          ]
        });

        if (ticketTags.length > 0) {
          ticketTags.map(async t => {
            if (
              !isNil(t?.tag.nextLaneId) &&
              t?.tag.nextLaneId > 0 &&
              t?.tag.timeLane > 0
            ) {
              const nextTag = await Tag.findByPk(t?.tag.nextLaneId);

              const dataLimite = new Date();
              dataLimite.setHours(
                dataLimite.getHours() - Number(t.tag.timeLane)
              );
              const dataUltimaInteracaoChamado = new Date(t.ticket.updatedAt);

              if (dataUltimaInteracaoChamado < dataLimite) {
                await TicketTag.destroy({
                  where: { ticketId: t.ticketId, tagId: t.tagId }
                });
                await TicketTag.create({
                  ticketId: t.ticketId,
                  tagId: nextTag.id
                });

                const whatsapp = await Whatsapp.findByPk(t.ticket.whatsappId);

                if (
                  !isNil(nextTag.greetingMessageLane) &&
                  nextTag.greetingMessageLane !== ""
                ) {
                  const bodyMessage = nextTag.greetingMessageLane;

                  const contact = await Contact.findByPk(t.ticket.contactId);
                  const ticketUpdate = await ShowTicketService(
                    t.ticketId,
                    companyId
                  );

                  await SendMessage(
                    whatsapp,
                    {
                      number: contact.number,
                      body: `${formatBody(bodyMessage, ticketUpdate)}`,
                      mediaPath: null,
                      companyId: companyId
                    },
                    contact.isGroup
                  );
                }
              }
            }
          });
        }
      } catch (e: any) {
        Sentry.captureException(e);
        logger.error("Process Lanes -> Verify: error", e.message);
        throw e;
      }
    });
  });
  job.start();
}

async function handleCloseTicketsAutomatic() {
  const job = new CronJob("*/1 * * * *", async () => {
    const companies = await Company.findAll({
      where: {
        status: true
      }
    });
    companies.map(async c => {
      try {
        const companyId = c.id;
        await ClosedAllOpenTickets(companyId);
      } catch (e: any) {
        Sentry.captureException(e);
        logger.error("ClosedAllOpenTickets -> Verify: error", e.message);
        throw e;
      }
    });
  });
  job.start();
}

handleProcessLanes();
handleCloseTicketsAutomatic();
handleRandomUser();

export async function startQueueProcess() {
  new CronJob("0 * * * * *", () => handleVerifySchedules()).start();
  // Otimizado: mudado de 20s para 1 minuto para reduzir carga no banco
  new CronJob("0 * * * * *", () => handleVerifyCampaigns()).start();
  new CronJob("* * * * *", () => handleLoginStatus()).start();
  new CronJob("0 * * * * *", () => handleVerifyQueue()).start();
  new CronJob("0 * * * * *", () => handleConfirmationTimeouts()).start();
}

export async function runDispatchCampaignByShipping(
  campaignId: number,
  campaignShippingId: number
): Promise<void> {
  try {
    const cs = await CampaignShipping.findByPk(campaignShippingId);
    if (!cs) return;
    await handleDispatchCampaign({
      data: {
        campaignId,
        campaignShippingId,
        contactListItemId: cs.contactId
      }
    });
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`Erro em runDispatchCampaignByShipping: ${err.message}`);
  }
}

function validateMediaPath(
  companyId: number,
  mediaPath: string
): string | undefined {
  try {
    if (!mediaPath) {
      return undefined;
    }

    const possiblePaths = [
      path.resolve(__dirname, "..", "public", `company${companyId}`, mediaPath),
      path.resolve("public", `company${companyId}`, mediaPath),
      path.resolve(
        __dirname,
        "..",
        "..",
        "public",
        `company${companyId}`,
        mediaPath
      ),
      path.resolve("public", `company${companyId}`, path.basename(mediaPath))
    ];

    for (const fullPath of possiblePaths) {
      if (fs.existsSync(fullPath)) {
        return path.join(`company${companyId}`, mediaPath);
      }
    }

    logger.error(
      `Arquivo de mídia não encontrado nos caminhos tentados: ${possiblePaths.join(
        ", "
      )}`
    );
    return undefined;
  } catch (err) {
    logger.error(`Erro ao validar caminho de mídia: ${err.message}`);
    return undefined;
  }
}
