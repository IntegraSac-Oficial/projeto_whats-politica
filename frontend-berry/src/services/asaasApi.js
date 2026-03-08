import api from './api';

// ==============================|| ASAAS PAYMENT GATEWAY API ||============================== //

/**
 * Criar cobrança para uma fatura via Asaas
 * @param {number|string} invoiceId - ID da fatura
 * @param {string} billingType - Tipo de pagamento: "PIX" | "BOLETO" | "CREDIT_CARD"
 * @param {object} [creditCardData] - Dados do cartão (obrigatório para CREDIT_CARD)
 * @param {object} [creditCardData.creditCard] - { holderName, number, expiryMonth, expiryYear, ccv }
 * @param {object} [creditCardData.creditCardHolderInfo] - { name, email, cpfCnpj, postalCode, phone }
 */
export const createPayment = async (invoiceId, billingType, creditCardData) => {
  const payload = { invoiceId, billingType };
  if (creditCardData) {
    payload.creditCard = creditCardData.creditCard;
    payload.creditCardHolderInfo = creditCardData.creditCardHolderInfo;
  }
  const { data } = await api.post('/asaas/payments', payload);
  return data;
};

/**
 * Buscar status de pagamento de uma fatura
 * @param {number|string} invoiceId - ID da fatura
 */
export const getPaymentStatus = async (invoiceId) => {
  const { data } = await api.get(`/asaas/payments/${invoiceId}`);
  return data;
};

/**
 * Criar assinatura recorrente no Asaas
 * @param {number|string} planId - ID do plano (não usado diretamente na rota, mas enviado no body)
 * @param {string} billingType - Tipo de pagamento: "PIX" | "BOLETO" | "CREDIT_CARD"
 */
export const createSubscription = async (planId, billingType) => {
  const { data } = await api.post('/asaas/subscriptions', { planId, billingType });
  return data;
};

/**
 * Cancelar assinatura no Asaas
 * @param {number|string} subscriptionId - ID da assinatura
 */
export const cancelSubscription = async (subscriptionId) => {
  const { data } = await api.delete(`/asaas/subscriptions/${subscriptionId}`);
  return data;
};

/**
 * Buscar configurações do gateway de pagamento (superadmin)
 */
export const getGatewaySettings = async () => {
  const { data } = await api.get('/gateway-settings');
  return data;
};

/**
 * Atualizar configurações do gateway de pagamento (superadmin)
 * @param {object} data - Configurações a serem salvas
 */
export const updateGatewaySettings = async (settingsData) => {
  const { data } = await api.put('/gateway-settings', settingsData);
  return data;
};

/**
 * Validar conexão com o gateway Asaas (superadmin)
 */
export const validateGatewayConnection = async () => {
  const { data } = await api.post('/gateway-settings/validate');
  return data;
};

/**
 * Buscar faturas com filtros opcionais
 * @param {object} [filters] - Filtros opcionais (status, companyId, dateStart, dateEnd, etc.)
 */
export const getInvoices = async (filters) => {
  const { data } = await api.get('/invoices', { params: filters });
  return data;
};

/**
 * Marcar fatura como paga manualmente (superadmin)
 * @param {number|string} invoiceId - ID da fatura
 */
export const markInvoiceAsPaid = async (invoiceId) => {
  const { data } = await api.put(`/invoices/${invoiceId}`, { status: 'paid' });
  return data;
};


// ==============================|| ASAAS COMPANY SYNC API ||============================== //

/**
 * Sincronizar empresa com o Asaas (criar cliente no Asaas)
 * @param {number|string} companyId - ID da empresa
 */
export const syncCompanyAsaas = async (companyId) => {
  const { data } = await api.post(`/companies/${companyId}/sync-asaas`);
  return data;
};

/**
 * Criar cobrança avulsa no Asaas para uma empresa
 * @param {number|string} companyId - ID da empresa
 * @param {object} paymentData - { billingType, value, dueDate, description }
 */
export const createCompanyPayment = async (companyId, paymentData) => {
  const { data } = await api.post(`/companies/${companyId}/asaas-payment`, paymentData);
  return data;
};

/**
 * Criar assinatura recorrente no Asaas para uma empresa (fluxo superadmin)
 * @param {object} subscriptionData - { customerId, billingType, value, cycle, description }
 */
export const createCompanySubscription = async (subscriptionData) => {
  const { data } = await api.post('/asaas/subscriptions', subscriptionData);
  return data;
};


// ==============================|| NOTIFICATION API ||============================== //

/**
 * Notificar uma empresa específica sobre vencimento via WhatsApp
 * @param {number|string} companyId - ID da empresa
 */
export const notifyCompanyExpiring = async (companyId) => {
  const { data } = await api.post(`/companies/${companyId}/notify-expiring`);
  return data;
};

/**
 * Notificar todas as empresas vencendo/vencidas via WhatsApp
 */
export const notifyAllExpiring = async () => {
  const { data } = await api.post('/companies/notify-expiring');
  return data;
};
