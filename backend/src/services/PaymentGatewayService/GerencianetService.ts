import Gerencianet from "gn-api-sdk-typescript";
import options from "../../config/Gn";
import logger from "../../utils/logger";
import {
  IPaymentGateway,
  CreateCustomerData,
  CustomerResult,
  CreatePaymentData,
  PaymentResult,
  CreateSubscriptionData,
  SubscriptionResult,
  UpdateCustomerData,
  WebhookResult
} from "./IPaymentGateway";

export class GerencianetService implements IPaymentGateway {
  async createCustomer(data: CreateCustomerData): Promise<CustomerResult> {
    // Gerencianet PIX uses devedor inline — no separate customer creation needed
    return { customerId: data.cpfCnpj };
  }

  async updateCustomer(
    _customerId: string,
    _data: UpdateCustomerData
  ): Promise<void> {
    // No-op: Gerencianet doesn't have a separate customer entity to update
  }

  async createPayment(data: CreatePaymentData): Promise<PaymentResult> {
    if (data.billingType !== "PIX") {
      throw new Error("Gerencianet suporta apenas pagamentos via PIX.");
    }

    const gerencianet = new Gerencianet(options);

    const doc = data.creditCardHolderInfo?.cpfCnpj?.replace(/\D/g, "") ||
      data.customerId.replace(/\D/g, "");

    const devedor: any = {};
    if (doc.length === 11) {
      devedor.cpf = doc;
    } else {
      devedor.cnpj = doc;
    }

    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    });
    const price = formatter.format(data.value).replace("$", "");

    const body = {
      calendario: {
        expiracao: 3600
      },
      devedor,
      valor: {
        original: price
      },
      chave: process.env.GERENCIANET_CHAVEPIX,
      solicitacaoPagador: `#Fatura:${data.externalReference}`
    };

    try {
      const pix = await gerencianet.pixCreateImmediateCharge(null, body);
      const qrcode = await gerencianet.pixGenerateQRCode({ id: pix.loc.id });

      return {
        paymentId: pix.txid,
        status: pix.status,
        billingType: "PIX",
        pixQrCodeImage: qrcode.imagemQrcode,
        pixCopyPaste: qrcode.qrcode
      };
    } catch (error: any) {
      logger.error("Gerencianet PIX charge error", { error: error.message });
      throw new Error(
        "Erro ao gerar cobrança PIX via Gerencianet. Tente novamente."
      );
    }
  }

  async createSubscription(
    _data: CreateSubscriptionData
  ): Promise<SubscriptionResult> {
    throw new Error(
      "Gerencianet não suporta assinaturas recorrentes nesta integração."
    );
  }

  async cancelSubscription(_subscriptionId: string): Promise<void> {
    throw new Error(
      "Gerencianet não suporta assinaturas recorrentes nesta integração."
    );
  }

  async updateSubscription(
    _subscriptionId: string,
    _data: Partial<CreateSubscriptionData>
  ): Promise<void> {
    throw new Error(
      "Gerencianet não suporta assinaturas recorrentes nesta integração."
    );
  }

  async handleWebhook(payload: any): Promise<WebhookResult> {
    // Gerencianet PIX webhook sends { pix: [{ txid, ... }] }
    if (payload?.pix && Array.isArray(payload.pix) && payload.pix.length > 0) {
      const firstPix = payload.pix[0];

      const gerencianet = new Gerencianet(options);
      const detalhe = await gerencianet.pixDetailCharge({
        txid: firstPix.txid
      });

      const invoiceRef = detalhe.solicitacaoPagador?.replace("#Fatura:", "") || "";

      return {
        event: detalhe.status === "CONCLUIDA" ? "PAYMENT_CONFIRMED" : detalhe.status,
        paymentId: firstPix.txid,
        status: detalhe.status === "CONCLUIDA" ? "paid" : detalhe.status,
        externalReference: invoiceRef
      };
    }

    // Test webhook event
    if (payload?.evento === "teste_webhook") {
      return {
        event: "teste_webhook",
        paymentId: "",
        status: "test"
      };
    }

    return {
      event: "UNKNOWN",
      paymentId: "",
      status: "unknown"
    };
  }

  async validateConnection(): Promise<boolean> {
    try {
      new Gerencianet(options);
      return true;
    } catch {
      return false;
    }
  }
}
