import Setting from "../../models/Setting";
import { IPaymentGateway } from "./IPaymentGateway";
import { AsaasService } from "./AsaasService";
import { GerencianetService } from "./GerencianetService";

class PaymentGatewayFactory {
  static async getGateway(): Promise<IPaymentGateway> {
    const setting = await Setting.findOne({
      where: {
        companyId: 1,
        key: "activePaymentGateway"
      }
    });

    if (setting?.value === "asaas") {
      return new AsaasService();
    }

    return new GerencianetService();
  }
}

export default PaymentGatewayFactory;
