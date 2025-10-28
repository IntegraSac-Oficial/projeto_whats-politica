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

      // Get operation configuration
      const operationConfig = this.getOperationConfig(operation);
      if (!operationConfig) {
        throw new Error(`Operação não suportada: ${operation}`);
      }

      // Build full URL
      const fullUrl = this.buildUrl(apiUrl, operationConfig.endpoint, parameters);

      // Build headers with authentication
      const headers = [
        { key: 'X-API-Token', value: apiToken },
        { key: 'Content-Type', value: 'application/json' },
        { key: 'Accept', value: 'application/json' }
      ];

      // Build query params or body based on method
      let queryParams: Array<{ key: string; value: string }> = [];
      let body = '';

      if (operationConfig.method === 'GET') {
        // For GET requests, add parameters as query params
        queryParams = this.buildQueryParams(parameters, operationConfig.parameters);
      } else {
        // For POST/PUT/DELETE, add parameters as body
        body = this.buildBody(parameters, operationConfig.parameters);
      }

      // Create HTTP node data structure
      const httpNodeData = {
        method: operationConfig.method,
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

      // Execute using HttpNodeExecutor
      const result = await HttpNodeExecutor.execute(httpNode, variables);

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
        parameters: ['customer_name', 'customer_phone', 'service_id', 'professional_id', 'appointment_date', 'appointment_time']
      },
      'verificar_disponibilidade': {
        method: 'GET' as const,
        endpoint: '/appointments/availability',
        parameters: ['professional_id', 'service_id', 'date']
      },
      'listar_servicos': {
        method: 'GET' as const,
        endpoint: '/services',
        parameters: []
      },
      'listar_profissionais': {
        method: 'GET' as const,
        endpoint: '/professionals',
        parameters: ['service_id']
      },
      'cancelar_agendamento': {
        method: 'DELETE' as const,
        endpoint: '/appointments/{id}',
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

    // Replace path parameters (e.g., {id} with actual values)
    if (endpoint.includes('{id}') && parameters.appointment_id) {
      processedEndpoint = endpoint.replace('{id}', parameters.appointment_id);
    }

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
    allowedParams: string[]
  ): Array<{ key: string; value: string }> {
    const queryParams: Array<{ key: string; value: string }> = [];

    for (const param of allowedParams) {
      if (parameters[param] !== undefined && parameters[param] !== null && parameters[param] !== '') {
        queryParams.push({
          key: param,
          value: String(parameters[param])
        });
      }
    }

    return queryParams;
  }

  /**
   * Build request body for POST/PUT requests
   */
  private static buildBody(
    parameters: Record<string, any>,
    allowedParams: string[]
  ): string {
    const bodyData: Record<string, any> = {};

    for (const param of allowedParams) {
      if (parameters[param] !== undefined && parameters[param] !== null && parameters[param] !== '') {
        bodyData[param] = parameters[param];
      }
    }

    return JSON.stringify(bodyData);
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