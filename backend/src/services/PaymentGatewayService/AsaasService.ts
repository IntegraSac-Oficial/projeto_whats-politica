import axios from "axios";
import Setting from "../../models/Setting";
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

export class AsaasService implements IPaymentGateway {
  private async request(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body?: any
  ): Promise<any> {
    const apiKeySetting = await Setting.findOne({
      where: { companyId: 1, key: "asaasApiKey" }
    });
    const envSetting = await Setting.findOne({
      where: { companyId: 1, key: "asaasEnvironment" }
    });

    const apiKey = apiKeySetting?.value;
    const environment = envSetting?.value || "sandbox";

    if (!apiKey) {
      throw new Error(
        "Erro de autenticação com o gateway de pagamento. Verifique as credenciais."
      );
    }

    const baseUrl =
      environment === "production"
        ? "https://api.asaas.com/v3"
        : "https://sandbox.asaas.com/api/v3";

    try {
      const response = await axios({
        method,
        url: `${baseUrl}${path}`,
        data: body,
        headers: {
          access_token: apiKey
        },
        timeout: 30000
      });

      return response.data;
    } catch (error: any) {
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || !error.response) {
        logger.error("Asaas API network/timeout error", {
          method,
          path,
          error: error.message
        });
        throw new Error(
          "Serviço de pagamento temporariamente indisponível. Tente novamente em alguns minutos."
        );
      }

      const status = error.response?.status;

      if (status === 400) {
        const asaasErrors: { code?: string; description?: string }[] =
          error.response?.data?.errors || [];
        const mappedErrors = asaasErrors.map(e => ({
          field: e.code || "unknown",
          message: e.description || "Erro de validação"
        }));
        const message = mappedErrors
          .map(e => `${e.field}: ${e.message}`)
          .join("; ");
        const err: any = new Error(
          `Erro de validação no gateway de pagamento: ${message}`
        );
        err.details = mappedErrors;
        throw err;
      }

      if (status === 401) {
        logger.error("Asaas API authentication error", { method, path });
        throw new Error(
          "Erro de autenticação com o gateway de pagamento. Verifique as credenciais."
        );
      }

      if (status === 429) {
        logger.warn("Asaas API rate limit hit", { method, path });
        throw new Error(
          "Serviço de pagamento temporariamente indisponível. Tente novamente em alguns minutos."
        );
      }

      logger.error("Asaas API unexpected error", {
        method,
        path,
        status,
        data: error.response?.data
      });
      throw new Error(
        "Erro inesperado no gateway de pagamento. Tente novamente."
      );
    }
  }

  async validateConnection(): Promise<boolean> {
    try {
      await this.request("GET", "/finance/balance");
      return true;
    } catch {
      return false;
    }
  }

  async createCustomer(data: CreateCustomerData): Promise<CustomerResult> {
    const response = await this.request("POST", "/customers", {
      name: data.name,
      email: data.email,
      cpfCnpj: data.cpfCnpj
    });
    return { customerId: response.id };
  }

  async updateCustomer(
    customerId: string,
    data: UpdateCustomerData
  ): Promise<void> {
    await this.request("PUT", `/customers/${customerId}`, {
      name: data.name,
      email: data.email,
      cpfCnpj: data.cpfCnpj
    });
  }

  async createPayment(data: CreatePaymentData): Promise<PaymentResult> {
    const methodsSetting = await Setting.findOne({
      where: { companyId: 1, key: "enabledPaymentMethods" }
    });
    const enabledMethods = methodsSetting?.value
      ? methodsSetting.value.split(",").map(m => m.trim())
      : [];

    if (!enabledMethods.includes(data.billingType)) {
      throw new Error(
        `Método de pagamento não habilitado: ${data.billingType}`
      );
    }

    const response = await this.request("POST", "/payments", {
      customer: data.customerId,
      billingType: data.billingType,
      value: data.value,
      dueDate: data.dueDate,
      description: data.description,
      externalReference: data.externalReference,
      ...(data.creditCard && { creditCard: data.creditCard }),
      ...(data.creditCardHolderInfo && {
        creditCardHolderInfo: data.creditCardHolderInfo
      })
    });

    let pixData: any = null;
    if (data.billingType === "PIX") {
      pixData = await this.request("GET", `/payments/${response.id}/pixQrCode`);
    }

    return {
      paymentId: response.id,
      status: response.status,
      billingType: response.billingType,
      bankSlipUrl: response.bankSlipUrl,
      invoiceUrl: response.invoiceUrl,
      pixQrCodeImage: pixData?.encodedImage,
      pixCopyPaste: pixData?.payload
    };
  }

  async createSubscription(
    data: CreateSubscriptionData
  ): Promise<SubscriptionResult> {
    const response = await this.request("POST", "/subscriptions", {
      customer: data.customerId,
      billingType: data.billingType,
      value: data.value,
      cycle: data.cycle,
      description: data.description,
      externalReference: data.externalReference
    });
    return { subscriptionId: response.id, status: response.status };
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.request("DELETE", `/subscriptions/${subscriptionId}`);
  }

  async updateSubscription(
    subscriptionId: string,
    data: Partial<CreateSubscriptionData>
  ): Promise<void> {
    await this.request("PUT", `/subscriptions/${subscriptionId}`, {
      ...data
    });
  }

  async handleWebhook(payload: any): Promise<WebhookResult> {
      const event = payload?.event;
      const payment = payload?.payment;

      return {
        event: event || "",
        paymentId: payment?.id || "",
        status: payment?.status || "",
        externalReference: payment?.externalReference
      };
    }

}
