import { Request, Response } from "express";
import Company from "../models/Company";
import Invoices from "../models/Invoices";
import Plan from "../models/Plan";
import Subscriptions from "../models/Subscriptions";
import PaymentGatewayFactory from "../services/PaymentGatewayService/PaymentGatewayFactory";
import logger from "../utils/logger";

export const createPayment = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { invoiceId, billingType, creditCard, creditCardHolderInfo } = req.body;

    if (!invoiceId || !billingType) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "invoiceId e billingType são obrigatórios."
      });
    }

    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({
        error: "COMPANY_NOT_FOUND",
        message: "Empresa não encontrada."
      });
    }

    if (!company.document || company.document.replace(/\D/g, "").length === 0) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "É necessário informar o CPF ou CNPJ da empresa para gerar cobranças."
      });
    }

    if (!company.email) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "É necessário informar o email da empresa para gerar cobranças."
      });
    }

    const invoice = await Invoices.findByPk(invoiceId);
    if (!invoice) {
      return res.status(404).json({
        error: "INVOICE_NOT_FOUND",
        message: "Fatura não encontrada."
      });
    }

    if (invoice.status === "paid") {
      return res.status(400).json({
        error: "INVOICE_ALREADY_PAID",
        message: "Esta fatura já foi paga."
      });
    }

    const plan = await Plan.findByPk(company.planId);
    if (!plan) {
      return res.status(404).json({
        error: "PLAN_NOT_FOUND",
        message: "Plano não encontrado."
      });
    }

    if (!plan.amount) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "O plano não possui valor definido."
      });
    }

    const gateway = await PaymentGatewayFactory.getGateway();

    // Create customer in Asaas if not exists
    if (!company.asaasCustomerId) {
      const customerResult = await gateway.createCustomer({
        name: company.name,
        email: company.email,
        cpfCnpj: company.document.replace(/\D/g, "")
      });
      await company.update({ asaasCustomerId: customerResult.customerId });
    }

    const value = parseFloat(String(plan.amount));

    const paymentResult = await gateway.createPayment({
      customerId: company.asaasCustomerId,
      billingType,
      value,
      dueDate: invoice.dueDate,
      description: `Fatura #${invoice.id} - ${plan.name}`,
      externalReference: String(invoice.id),
      ...(creditCard && { creditCard }),
      ...(creditCardHolderInfo && { creditCardHolderInfo })
    });

    await invoice.update({
      asaasPaymentId: paymentResult.paymentId,
      paymentGateway: "asaas",
      billingType
    });

    return res.json({
      paymentId: paymentResult.paymentId,
      status: paymentResult.status,
      billingType: paymentResult.billingType,
      bankSlipUrl: paymentResult.bankSlipUrl,
      invoiceUrl: paymentResult.invoiceUrl,
      pixQrCodeImage: paymentResult.pixQrCodeImage,
      pixCopyPaste: paymentResult.pixCopyPaste
    });
  } catch (err: any) {
    logger.error("AsaasController.createPayment error", { error: err.message });
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      error: "PAYMENT_GATEWAY_ERROR",
      message: err.message || "Erro ao criar cobrança.",
      details: err.details
    });
  }
};

export const getPaymentStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { invoiceId } = req.params;

    const invoice = await Invoices.findByPk(invoiceId);
    if (!invoice) {
      return res.status(404).json({
        error: "INVOICE_NOT_FOUND",
        message: "Fatura não encontrada."
      });
    }

    return res.json({
      id: invoice.id,
      status: invoice.status,
      asaasPaymentId: invoice.asaasPaymentId,
      paymentGateway: invoice.paymentGateway,
      billingType: invoice.billingType,
      value: invoice.value,
      dueDate: invoice.dueDate
    });
  } catch (err: any) {
    logger.error("AsaasController.getPaymentStatus error", { error: err.message });
    return res.status(500).json({
      error: "INTERNAL_ERROR",
      message: "Erro ao buscar status do pagamento."
    });
  }
};

export const createSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { billingType, cycle, customerId: bodyCustomerId, value: bodyValue, description: bodyDescription } = req.body;

    if (!billingType) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "billingType é obrigatório."
      });
    }

    // Superadmin flow: customerId provided directly in body
    if (bodyCustomerId) {
      if (!bodyValue || bodyValue <= 0) {
        return res.status(400).json({
          error: "VALIDATION_ERROR",
          message: "O valor deve ser maior que zero."
        });
      }

      const gateway = await PaymentGatewayFactory.getGateway();
      const subscriptionResult = await gateway.createSubscription({
        customerId: bodyCustomerId,
        billingType,
        value: parseFloat(String(bodyValue)),
        cycle: cycle || "MONTHLY",
        description: bodyDescription || `Assinatura - ${billingType}`,
        externalReference: bodyCustomerId
      });

      return res.json({
        subscriptionId: subscriptionResult.subscriptionId,
        status: subscriptionResult.status
      });
    }

    // Existing flow: lookup company from authenticated user
    const { companyId } = req.user;
    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({
        error: "COMPANY_NOT_FOUND",
        message: "Empresa não encontrada."
      });
    }

    if (!company.document || company.document.replace(/\D/g, "").length === 0) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "É necessário informar o CPF ou CNPJ da empresa para criar assinatura."
      });
    }

    if (!company.email) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "É necessário informar o email da empresa para criar assinatura."
      });
    }

    const plan = await Plan.findByPk(company.planId);
    if (!plan) {
      return res.status(404).json({
        error: "PLAN_NOT_FOUND",
        message: "Plano não encontrado."
      });
    }

    if (!plan.amount) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "O plano não possui valor definido."
      });
    }

    const gateway = await PaymentGatewayFactory.getGateway();

    // Create customer in Asaas if not exists
    if (!company.asaasCustomerId) {
      const customerResult = await gateway.createCustomer({
        name: company.name,
        email: company.email,
        cpfCnpj: company.document.replace(/\D/g, "")
      });
      await company.update({ asaasCustomerId: customerResult.customerId });
    }

    const value = parseFloat(String(plan.amount));

    const subscriptionResult = await gateway.createSubscription({
      customerId: company.asaasCustomerId,
      billingType,
      value,
      cycle: cycle || "MONTHLY",
      description: `Assinatura - ${plan.name}`,
      externalReference: String(companyId)
    });

    // Save asaasSubscriptionId in Subscriptions
    let subscription = await Subscriptions.findOne({
      where: { companyId }
    });

    if (subscription) {
      await subscription.update({
        asaasSubscriptionId: subscriptionResult.subscriptionId,
        isActive: true
      });
    } else {
      subscription = await Subscriptions.create({
        companyId,
        asaasSubscriptionId: subscriptionResult.subscriptionId,
        isActive: true
      } as any);
    }

    return res.json({
      subscriptionId: subscriptionResult.subscriptionId,
      status: subscriptionResult.status
    });
  } catch (err: any) {
    logger.error("AsaasController.createSubscription error", { error: err.message });
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      error: "PAYMENT_GATEWAY_ERROR",
      message: err.message || "Erro ao criar assinatura.",
      details: err.details
    });
  }
};

export const updateSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { id } = req.params;
    const { planId } = req.body;

    const subscription = await Subscriptions.findByPk(id);
    if (!subscription) {
      return res.status(404).json({
        error: "SUBSCRIPTION_NOT_FOUND",
        message: "Assinatura não encontrada."
      });
    }

    if (!subscription.asaasSubscriptionId) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Assinatura não possui ID no Asaas."
      });
    }

    const newPlan = await Plan.findByPk(planId);
    if (!newPlan) {
      return res.status(404).json({
        error: "PLAN_NOT_FOUND",
        message: "Plano não encontrado."
      });
    }

    if (!newPlan.amount) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "O plano não possui valor definido."
      });
    }

    const gateway = await PaymentGatewayFactory.getGateway();
    const value = parseFloat(String(newPlan.amount));

    await gateway.updateSubscription(subscription.asaasSubscriptionId, {
      value
    });

    // Update company plan
    await Company.update({ planId }, { where: { id: companyId } });

    return res.json({
      message: "Assinatura atualizada com sucesso.",
      subscriptionId: subscription.asaasSubscriptionId,
      newPlanId: planId,
      newValue: value
    });
  } catch (err: any) {
    logger.error("AsaasController.updateSubscription error", { error: err.message });
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      error: "PAYMENT_GATEWAY_ERROR",
      message: err.message || "Erro ao atualizar assinatura.",
      details: err.details
    });
  }
};

export const cancelSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;

    const subscription = await Subscriptions.findByPk(id);
    if (!subscription) {
      return res.status(404).json({
        error: "SUBSCRIPTION_NOT_FOUND",
        message: "Assinatura não encontrada."
      });
    }

    if (!subscription.asaasSubscriptionId) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Assinatura não possui ID no Asaas."
      });
    }

    const gateway = await PaymentGatewayFactory.getGateway();

    await gateway.cancelSubscription(subscription.asaasSubscriptionId);

    await subscription.update({ isActive: false });

    return res.json({
      message: "Assinatura cancelada com sucesso.",
      subscriptionId: subscription.asaasSubscriptionId
    });
  } catch (err: any) {
    logger.error("AsaasController.cancelSubscription error", { error: err.message });
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      error: "PAYMENT_GATEWAY_ERROR",
      message: err.message || "Erro ao cancelar assinatura.",
      details: err.details
    });
  }
};
