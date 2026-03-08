export interface CreateCustomerData {
  name: string;
  email: string;
  cpfCnpj: string;
}

export interface CustomerResult {
  customerId: string;
}

export interface CreatePaymentData {
  customerId: string;
  billingType: "PIX" | "BOLETO" | "CREDIT_CARD";
  value: number;
  dueDate: string;
  description: string;
  externalReference: string;
  creditCard?: {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    ccv: string;
  };
  creditCardHolderInfo?: {
    name: string;
    email: string;
    cpfCnpj: string;
    postalCode: string;
    phone: string;
  };
}

export interface PaymentResult {
  paymentId: string;
  status: string;
  billingType: string;
  bankSlipUrl?: string;
  invoiceUrl?: string;
  pixQrCodeImage?: string;
  pixCopyPaste?: string;
}

export interface CreateSubscriptionData {
  customerId: string;
  billingType: "PIX" | "BOLETO" | "CREDIT_CARD";
  value: number;
  cycle:
    | "MONTHLY"
    | "WEEKLY"
    | "BIWEEKLY"
    | "QUARTERLY"
    | "SEMIANNUALLY"
    | "YEARLY";
  description: string;
  externalReference: string;
}

export interface SubscriptionResult {
  subscriptionId: string;
  status: string;
}

export interface WebhookResult {
  event: string;
  paymentId: string;
  status: string;
  externalReference?: string;
}

export interface UpdateCustomerData {
  name: string;
  email: string;
  cpfCnpj: string;
}

export interface IPaymentGateway {
  createCustomer(data: CreateCustomerData): Promise<CustomerResult>;
  updateCustomer(customerId: string, data: UpdateCustomerData): Promise<void>;
  createPayment(data: CreatePaymentData): Promise<PaymentResult>;
  createSubscription(
    data: CreateSubscriptionData
  ): Promise<SubscriptionResult>;
  cancelSubscription(subscriptionId: string): Promise<void>;
  updateSubscription(
    subscriptionId: string,
    data: Partial<CreateSubscriptionData>
  ): Promise<void>;
  handleWebhook(payload: any): Promise<WebhookResult>;
  validateConnection(): Promise<boolean>;
}
