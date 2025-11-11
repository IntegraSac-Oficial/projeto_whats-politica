import { IAgendamentoNode, TAgendamentoOperation } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import { HttpNodeExecutor } from "./HttpNodeExecutor";

interface AgendamentoExecutorResult {
  success: boolean;
  data?: any;
  status?: number;
  headers?: any;
  error?: string;
}

/**
 * Execute Agendamento Node requests
 * Wrapper around HttpNodeExecutor with predefined endpoints for scheduling API
 */
export class AgendamentoNodeExecutor {
  /**
   * Execute agendamento request based on node configuration
   */
  static async execute(
    node: IAgendamentoNode,
    variables: Record<string, any>
  ): Promise<AgendamentoExecutorResult> {
    try {
      const { apiUrl, apiToken, operation, parameters, setters } = node.data;

      console.log('🔍 [AGENDAMENTO EXECUTOR] Dados do nó:', {
        apiUrl,
        apiToken: apiToken ? '***' : 'undefined',
        operation,
        parameters,
        variables
      });

      // Get operation configuration
      const operationConfig = this.getOperationConfig(operation);
      if (!operationConfig) {
        throw new Error(`Operação não suportada: ${operation}`);
      }

      // Derivar endpoint/params efetivos (permite alternar entre dois endpoints conforme parâmetros)
      let effectiveMethod = operationConfig.method;
      let effectiveEndpoint = operationConfig.endpoint;
      let effectiveAllowedParams = [...operationConfig.parameters];
      let usedProfessionalEndpoint = false;

      if (operation === 'verificar_disponibilidade') {
        const professionalRaw = parameters?.professional_id ?? parameters?.professionalId ?? parameters?.professional;
        const hasProfessional = professionalRaw !== undefined && professionalRaw !== null && professionalRaw !== '';

        if (hasProfessional) {
          const professionalId = this.replaceVariables(String(professionalRaw), variables);
          // Quando há profissional, usar endpoint dedicado do profissional conforme documentação
          effectiveEndpoint = `/professionals/${professionalId}/availability`;
          // Para este endpoint, normalmente precisamos de date e service_id; incluir location_id se aplicável
          effectiveAllowedParams = ['date', 'service_id', 'serviceId', 'location_id', 'locationId'];
          logger.info(`[AGENDAMENTO EXECUTOR] Usando endpoint de disponibilidade do profissional: ${effectiveEndpoint}`);
          usedProfessionalEndpoint = true;
        } else {
          // Sem profissional, manter /appointments/availability
          effectiveEndpoint = '/appointments/availability';
          effectiveAllowedParams = ['professional_id', 'professionalId', 'staff_id', 'staffId', 'date', 'service_id', 'serviceId', 'location_id', 'locationId'];
          logger.info(`[AGENDAMENTO EXECUTOR] Usando endpoint de disponibilidade geral de agendamentos: ${effectiveEndpoint}`);
        }
      }

      // Build full URL
      const fullUrl = this.buildUrl(apiUrl, effectiveEndpoint, parameters);

      // Build headers with authentication
      const headers = [
        { key: 'X-API-Token', value: apiToken },
        { key: 'Content-Type', value: 'application/json' },
        { key: 'Accept', value: 'application/json' }
      ];

      // Build query params or body based on method
      let queryParams: Array<{ key: string; value: string }> = [];
      let body = '';

      if (effectiveMethod === 'GET') {
        // For GET requests, add parameters as query params
        queryParams = this.buildQueryParams(parameters, effectiveAllowedParams, variables);
      } else {
        // For POST/PUT/DELETE, add parameters as body
        body = this.buildBody(parameters, effectiveAllowedParams, variables);
      }

      // Create HTTP node data structure
      const httpNodeData = {
        method: effectiveMethod,
        url: fullUrl,
        headers,
        queryParams,
        body,
        setters,
        variablesTestValues: {}
      };

      // Create temporary HTTP node
      const httpNode = {
        ...node,
        type: 'http' as const,
        data: httpNodeData
      };

      logger.info(`Executing agendamento operation: ${operation} -> ${operationConfig.method} ${fullUrl}`);

      // Execute usando HttpNodeExecutor
      const result = await HttpNodeExecutor.execute(httpNode, variables);

      // Fallback: se for verificar_disponibilidade com endpoint do profissional e vier vazio, tentar endpoint geral
      if (operation === 'verificar_disponibilidade' && usedProfessionalEndpoint && result.success) {
        const empty = this.isAvailabilityEmpty(result.data);
        if (empty) {
          logger.warn('[AGENDAMENTO EXECUTOR] Disponibilidade do profissional veio vazia. Tentando fallback em /appointments/availability');

          const fallbackEndpoint = '/appointments/availability';
          const fallbackUrl = this.buildUrl(apiUrl, fallbackEndpoint, parameters);
          const fallbackAllowedParams = ['professional_id', 'professionalId', 'staff_id', 'staffId', 'date', 'service_id', 'serviceId', 'location_id', 'locationId'];

          const fallbackHttpNode = {
            ...node,
            type: 'http' as const,
            data: {
              method: 'GET' as const,
              url: fallbackUrl,
              headers,
              queryParams: this.buildQueryParams(parameters, fallbackAllowedParams, variables),
              body: '',
              setters,
              variablesTestValues: {}
            }
          };

          const fallbackResult = await HttpNodeExecutor.execute(fallbackHttpNode, variables);
          // Se o fallback tiver sucesso e não estiver vazio, retornar ele
          const fallbackEmpty = !fallbackResult.success ? true : this.isAvailabilityEmpty(fallbackResult.data);
          if (fallbackResult.success && !fallbackEmpty) {
            logger.info('[AGENDAMENTO EXECUTOR] Fallback retornou disponibilidade. Usando resultado do endpoint geral.');
            return {
              success: fallbackResult.success,
              data: fallbackResult.data,
              status: fallbackResult.status,
              headers: fallbackResult.headers,
              error: fallbackResult.error
            };
          } else {
            logger.warn('[AGENDAMENTO EXECUTOR] Fallback também vazio ou sem sucesso. Mantendo resposta original.');
          }
        }
      }

      return {
        success: result.success,
        data: result.data,
        status: result.status,
        headers: result.headers,
        error: result.error
      };

    } catch (error: any) {
      logger.error(`Error executing agendamento node: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get operation configuration based on operation type
   */
  private static getOperationConfig(operation: TAgendamentoOperation) {
    const operations = {
      'listar_agendamentos': {
        method: 'GET' as const,
        endpoint: '/appointments',
        parameters: ['customer_name', 'service_id', 'professional_id', 'date_from', 'date_to']
      },
      'criar_agendamento': {
        method: 'POST' as const,
        endpoint: '/appointments',
        parameters: ['customer_id', 'service_id', 'staff_id', 'date', 'time']
      },
      'verificar_disponibilidade': {
        method: 'GET' as const,
        endpoint: '/appointments/availability',
        parameters: ['professional_id', 'professionalId', 'service_id', 'serviceId', 'date']
      },
      'listar_dias_disponiveis': {
        method: 'GET' as const,
        endpoint: '/professionals/{professional_id}/available-days',
        parameters: ['professional_id', 'service_id', 'days']
      },
      'listar_servicos': {
        method: 'GET' as const,
        endpoint: '/services',
        parameters: []
      },
      'listar_profissionais': {
        method: 'GET' as const,
        endpoint: '/professionals',
        parameters: ['page', 'limit', 'search', 'status', 'location_id', 'service_id', 'serviceId']
      },
      'cancelar_agendamento': {
        method: 'DELETE' as const,
        endpoint: '/appointments/{id}',
        parameters: ['appointment_id']
      },
      'listar_clientes': {
        method: 'GET' as const,
        endpoint: '/customers',
        parameters: ['page', 'limit', 'search', 'status', 'disabled', 'order_by', 'order_dir']
      },
      'obter_cliente': {
        method: 'GET' as const,
        endpoint: '/customers/{id}',
        parameters: ['customer_id']
      },
      'criar_cliente': {
        method: 'POST' as const,
        endpoint: '/customers',
        parameters: ['name', 'email', 'phone', 'gender', 'time_zone', 'details', 'password', 'status', 'disabled']
      },
      'atualizar_cliente': {
        method: 'PUT' as const,
        endpoint: '/customers/{id}',
        parameters: ['customer_id', 'name', 'email', 'phone', 'gender', 'time_zone', 'details', 'status', 'disabled', 'password']
      },
      'excluir_cliente': {
        method: 'DELETE' as const,
        endpoint: '/customers/{id}',
        parameters: ['customer_id']
      },
      'gerar_link_pagamento': {
        method: 'POST' as const,
        endpoint: '/appointments/{id}/payment-link',
        parameters: ['appointment_id']
      },
      'verificar_status_pagamento': {
        method: 'GET' as const,
        endpoint: '/appointments/{id}/payment-status',
        parameters: ['appointment_id']
      }
    };

    return operations[operation];
  }

  /**
   * Build full URL with endpoint and parameter substitution
   */
  private static buildUrl(apiUrl: string, endpoint: string, parameters: Record<string, any>): string {
    let processedEndpoint = endpoint;

    // Replace generic path parameters like {professional_id}, {customer_id}, {id}, etc.
    // Try direct replacement from provided parameters; include special case mapping for {id} based on endpoint.
    processedEndpoint = processedEndpoint.replace(/\{([^}]+)\}/g, (_match, p1) => {
      const key = String(p1);
      
      // Determine the correct ID parameter based on endpoint context
      let sourceKey = key;
      if (key === 'id') {
        // Map {id} to appropriate ID parameter based on endpoint
        if (endpoint.includes('/customers/')) {
          sourceKey = 'customer_id';
        } else if (endpoint.includes('/appointments/')) {
          sourceKey = 'appointment_id';
        } else if (endpoint.includes('/professionals/')) {
          sourceKey = 'professional_id';
        } else {
          // Default fallback
          sourceKey = 'appointment_id';
        }
      }
      
      const value = parameters?.[sourceKey];
      return value !== undefined && value !== null ? String(value) : `{${key}}`;
    });

    // Normalize API base URL and ensure version segment (/v1) is present
    const normalizeApiUrl = (url: string): string => {
      let normalized = (url || '').trim();
      // remove trailing slashes and spaces
      normalized = normalized.replace(/\s+/g, '').replace(/\/+$/, '');

      const hasApiSegment = /\/api(?:\/|$)/.test(normalized);
      const hasVersionSegment = /\/v\d+(?:\/|$)/.test(normalized);

      // If points to "/api" but no version, default to v1
      if (hasApiSegment && !hasVersionSegment) {
        normalized = `${normalized}/v1`;
      }

      return normalized;
    };

    const cleanApiUrl = normalizeApiUrl(apiUrl);
    const cleanEndpoint = processedEndpoint.startsWith('/') ? processedEndpoint : `/${processedEndpoint}`;

    return `${cleanApiUrl}${cleanEndpoint}`;
  }

  /**
   * Build query parameters for GET requests
   */
  private static buildQueryParams(
    parameters: Record<string, any>,
    allowedParams: string[],
    variables: Record<string, any> = {}
  ): Array<{ key: string; value: string }> {
    console.log('🔍 [BUILD QUERY PARAMS] Input:', {
      parameters,
      allowedParams,
      variables
    });

    const queryParams: Array<{ key: string; value: string }> = [];

    // Map of aliases → canonical source keys
    const aliasToSource: Record<string, string> = {
      // serviços
      serviceId: 'service_id',
      service: 'service_id',
      // profissionais e staff
      professionalId: 'professional_id',
      professional: 'professional_id',
      staffId: 'staff_id',
      staff: 'staff_id',
      // permitir que staff_id seja preenchido a partir de professional_id quando necessário
      staff_id: 'professional_id',
      // clientes
      customerId: 'customer_id',
      customer: 'customer_id',
      // localização
      locationId: 'location_id',
      branchId: 'branch_id'
    };

    for (const param of allowedParams) {
      // Try direct value; if undefined, try canonical source via alias map
      const sourceKey = aliasToSource[param];
      const candidateValue = parameters[param] ?? (sourceKey ? parameters[sourceKey] : undefined);

      console.log(`🔍 [BUILD QUERY PARAMS] Processando parâmetro: ${param}`, {
        value: candidateValue,
        directValue: parameters[param],
        viaAliasFrom: sourceKey,
        aliasSourceValue: sourceKey ? parameters[sourceKey] : undefined,
        exists: candidateValue !== undefined,
        notNull: candidateValue !== null,
        notEmpty: candidateValue !== ''
      });

      if (candidateValue !== undefined && candidateValue !== null && candidateValue !== '') {
        // Replace variables in parameter value before adding to query params
        const rawValue = String(candidateValue);
        const processedValue = this.replaceVariables(rawValue, variables);

        console.log(`🔍 [BUILD QUERY PARAMS] Adicionando: ${param} = ${processedValue}`);

        queryParams.push({
          key: param,
          value: processedValue
        });
      }
    }

    console.log('🔍 [BUILD QUERY PARAMS] Resultado final:', queryParams);
    return queryParams;
  }

  /**
   * Build request body for POST/PUT requests
   */
  private static buildBody(
    parameters: Record<string, any>,
    allowedParams: string[],
    variables: Record<string, any> = {}
  ): string {
    console.log('🔍 [BUILD BODY] Input:', {
      parameters,
      allowedParams,
      variables
    });

    const bodyData: Record<string, any> = {};

    // Map of aliases → canonical source keys
    const aliasToSource: Record<string, string> = {
      // serviços
      serviceId: 'service_id',
      service: 'service_id',
      // profissionais e staff
      professionalId: 'professional_id',
      professional: 'professional_id',
      staffId: 'staff_id',
      staff: 'staff_id',
      staff_id: 'professional_id',
      // clientes
      customerId: 'customer_id',
      customer: 'customer_id',
      // localização
      locationId: 'location_id',
      branchId: 'branch_id'
    };

    for (const param of allowedParams) {
      const sourceKey = aliasToSource[param];
      const candidateValue = parameters[param] ?? (sourceKey ? parameters[sourceKey] : undefined);

      console.log(`🔍 [BUILD BODY] Processando parâmetro: ${param}`, {
        value: candidateValue,
        directValue: parameters[param],
        viaAliasFrom: sourceKey,
        aliasSourceValue: sourceKey ? parameters[sourceKey] : undefined,
        exists: candidateValue !== undefined,
        notNull: candidateValue !== null,
        notEmpty: candidateValue !== ''
      });

      if (candidateValue !== undefined && candidateValue !== null && candidateValue !== '') {
        // Replace variables in parameter value before adding to body
        const processedValue = this.replaceVariables(String(candidateValue), variables);
        
        console.log(`🔍 [BUILD BODY] Adicionando ao body: ${param} = ${processedValue}`);
        
        bodyData[param] = processedValue;
      }
    }

    const finalBody = JSON.stringify(bodyData);
    console.log('🔍 [BUILD BODY] Body final:', finalBody);
    
    return finalBody;
  }

  /**
   * Verifica se a resposta de disponibilidade está vazia em formatos comuns
   */
  private static isAvailabilityEmpty(payload: any): boolean {
    try {
      const d = payload?.data ?? payload;
      if (Array.isArray(d)) return d.length === 0;
      if (Array.isArray(d?.data)) return d.data.length === 0;
      const candidates = ['available_slots', 'slots', 'times', 'availability', 'horarios'];
      for (const key of candidates) {
        const v = d?.[key];
        if (Array.isArray(v)) return v.length === 0;
        if (v && typeof v === 'object') return Object.keys(v).length === 0;
      }
      // se não for array e não tiver chaves conhecidas, assumir não vazio
      return false;
    } catch (e) {
      return false;
    }
  }

  /**
   * Replace variables in string
   */
  private static replaceVariables(text: string, variables: Record<string, any>): string {
    let result = text;

    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      result = result.split(placeholder).join(String(value || ""));
    });

    return result;
  }

  /**
   * Test agendamento operation (used by test endpoint)
   */
  static async test(
    node: IAgendamentoNode,
    variables: Record<string, any> = {}
  ): Promise<AgendamentoExecutorResult> {
    // Execute with test variables
    return await this.execute(node, variables);
  }
}

export default AgendamentoNodeExecutor;