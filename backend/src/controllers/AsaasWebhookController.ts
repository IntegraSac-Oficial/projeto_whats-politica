import { Request, Response } from "express";
import Setting from "../models/Setting";
import Invoices from "../models/Invoices";
import Company from "../models/Company";
import Subscriptions from "../models/Subscriptions";
import { AsaasService } from "../services/PaymentGatewayService/AsaasService";
import { getIO } from "../libs/socket";
import logger from "../utils/logger";

const asaasService = new AsaasService();

export const handle = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    // Validate webhook token
    const token =
      req.headers["asaas-access-token"] ||
      req.query.token;

    const tokenSetting = await Setting.findOne({
      where: { companyId: 1, key: "asaasWebhookToken" }
    });

    const expectedToken = tokenSetting?.value;

    if (!expectedToken || token !== expectedToken) {
      logger.warn("Asaas webhook: invalid token", {
        receivedToken: token,
        hasExpectedToken: !!expectedToken
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Parse webhook payload
    const webhookResult = await asaasService.handleWebhook(req.body);
    const { event, paymentId, status, externalReference } = webhookResult;

    // Handle PAYMENT_CONFIRMED / PAYMENT_RECEIVED
    if (event === "PAYMENT_CONFIRMED" || event === "PAYMENT_RECEIVED") {
      const invoice = await Invoices.findOne({
        where: { asaasPaymentId: paymentId }
      });

      if (!invoice) {
        logger.warn("Asaas webhook: payment not found", {
          event,
          paymentId,
          externalReference
        });
        return res.json({ received: true });
      }

      await invoice.update({ status: "paid" });

      const company = await Company.findByPk(invoice.companyId);
      if (company) {
        const currentDueDate = new Date(company.dueDate);
        currentDueDate.setDate(currentDueDate.getDate() + 30);
        const newDueDate = currentDueDate.toISOString().split("T")[0];
        await company.update({ dueDate: newDueDate });

        const io = getIO();
        const companyUpdate = await Company.findByPk(company.id);
        io.of(String(company.id)).emit(`company-${company.id}-payment`, {
          action: "paid",
          company: companyUpdate
        });
      }

      return res.json({ received: true });
    }

    // Handle PAYMENT_OVERDUE
    if (event === "PAYMENT_OVERDUE") {
      const invoice = await Invoices.findOne({
        where: { asaasPaymentId: paymentId }
      });

      if (!invoice) {
        logger.warn("Asaas webhook: payment not found", {
          event,
          paymentId,
          externalReference
        });
        return res.json({ received: true });
      }

      await invoice.update({ status: "overdue" });

      const company = await Company.findByPk(invoice.companyId);
      if (company) {
        const io = getIO();
        const companyUpdate = await Company.findByPk(company.id);
        io.of(String(company.id)).emit(`company-${company.id}-payment`, {
          action: "overdue",
          company: companyUpdate
        });
      }

      return res.json({ received: true });
    }

    // Handle PAYMENT_CREATED (from subscription)
    if (event === "PAYMENT_CREATED") {
      const payment = req.body?.payment;

      if (payment?.subscription) {
        const subscription = await Subscriptions.findOne({
          where: { asaasSubscriptionId: payment.subscription }
        });

        if (subscription) {
          await Invoices.create({
            companyId: subscription.companyId,
            dueDate: payment.dueDate || new Date().toISOString().split("T")[0],
            status: "pending",
            value: payment.value,
            detail: payment.description || "Cobrança de assinatura",
            asaasPaymentId: payment.id,
            paymentGateway: "asaas",
            billingType: payment.billingType
          } as any);

          const io = getIO();
          const companyUpdate = await Company.findByPk(subscription.companyId);
          io.of(String(subscription.companyId)).emit(
            `company-${subscription.companyId}-payment`,
            {
              action: "created",
              company: companyUpdate
            }
          );
        } else {
          logger.warn("Asaas webhook: subscription not found for PAYMENT_CREATED", {
            subscriptionId: payment.subscription,
            paymentId
          });
        }
      }

      return res.json({ received: true });
    }

    // Unhandled event — log and return 200
    logger.info("Asaas webhook: unhandled event", { event, paymentId });
    return res.json({ received: true });
  } catch (err: any) {
    logger.error("Asaas webhook processing error", {
      error: err.message,
      stack: err.stack
    });
    return res.status(500).json({ error: "Internal server error" });
  }
};
